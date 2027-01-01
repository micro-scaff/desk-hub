/**
 * 逐页编码扫描结果，按导出格式生成图片、ZIP 或 PDF。
 */
import type {
  PDFDocument as PdfDocument
} from "pdf-lib";

import createZip from "@/shared/utils/createZip";
import {
  encodeTemporaryCanvas
} from "@/shared/utils/image";

import type {
  TScanFormat
} from "../types";

interface IExportScans {
  count: number;
  format: TScanFormat;
  render: (index: number) => Promise<HTMLCanvasElement>;
  signal: AbortSignal;
}

/**
 * 扫描页保持原比例，横向的纸张使用横向 A4。
 * @param pdf 接收扫描页的目标 PDF。
 * @param bytes 当前扫描页的图片字节。
 * @returns 图片嵌入并绘制到新页面后完成的任务。
 */
async function addPage(pdf: PdfDocument, bytes: Uint8Array): Promise<void> {
  const {
    PageSizes
  } = await import("pdf-lib");

  const image = await pdf.embedJpg(bytes);

  const [
    short,
    long
  ] = PageSizes.A4;

  const page = pdf.addPage(image.width > image.height ? [
    long,
    short
  ] : [
    short,
    long
  ]);

  const {
    width, height
  } = page.getSize();

  const size = image.scaleToFit(width, height);

  page.drawImage(image, {
    ...size,
    x: (width - size.width) / 2,
    y: (height - size.height) / 2
  });
}

/**
 * 按队列顺序逐页编码，单页图片直接保存，多页图片打包为 ZIP。
 * @param props 文档页数、输出方式和渲染任务。
 * @param props.count 待导出的总页数。
 * @param props.format 每页图片的格式或整份文档的 PDF 格式。
 * @param props.render 按从零开始的页索引生成一次性画布，编码后会释放。
 * @param props.signal 在渲染和编码过程中检查的取消信号。
 * @returns 所选格式的单张图片、图片压缩包或 PDF 字节。
 */
export default async function exportScans({
  count, format, render, signal
}: IExportScans): Promise<Uint8Array> {
  if (count < 1) {
    throw new Error("请先添加需要扫描的图片。");
  }

  let pdf: PdfDocument | undefined;

  if (format === "pdf") {
    const {
      PDFDocument: Pdf
    } = await import("pdf-lib");

    pdf = await Pdf.create();
  }

  const archive = !pdf && count !== 1 ? await createZip(signal) : undefined;

  let total = 0;

  for (let index = 0; index < count; index++) {
    signal.throwIfAborted();

    // eslint-disable-next-line no-await-in-loop -- 仅保留当前页的全尺寸画布。
    const canvas = await render(index);

    // eslint-disable-next-line no-await-in-loop -- 逐页编码并及时回收画布。
    const bytes = await encodeTemporaryCanvas(canvas, format === "png" ? "png" : "jpg", signal);

    total += bytes.byteLength;

    if (total > 120 * 1024 * 1024) {
      throw new Error("本批次扫描结果超过 120 MB，请分批处理或改用 JPG。");
    }

    if (pdf) {
      // eslint-disable-next-line no-await-in-loop -- PDF 页面顺序与列表一致。
      await addPage(pdf, bytes);
    } else if (archive) {
      // eslint-disable-next-line no-await-in-loop -- 按扫描顺序写入并及时释放本页编码结果。
      await archive.add(`扫描件-${String(index + 1).padStart(3, "0")}.${format}`, bytes);
    } else {
      return bytes;
    }
  }

  if (pdf) {
    signal.throwIfAborted();

    return pdf.save();
  }

  if (archive) {
    return archive.finish();
  }

  throw new Error("请先添加需要扫描的图片。");
}
