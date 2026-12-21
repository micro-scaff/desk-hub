import type {
  PDFDocument as PdfDocument
} from "pdf-lib";

import {
  canvasBytes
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

/** 扫描页保持原比例，横向的纸张使用横向 A4。 */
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

/** 单页直接保存，多页按用户排序生成独立图片的 ZIP 或一份 PDF。 */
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

  const files: Record<string, Uint8Array> = {};

  let total = 0;

  for (let index = 0; index < count; index++) {
    signal.throwIfAborted();

    // eslint-disable-next-line no-await-in-loop -- 仅保留当前页的全尺寸画布。
    const canvas = await render(index);

    let bytes: Uint8Array;

    try {
      signal.throwIfAborted();
      // eslint-disable-next-line no-await-in-loop -- 编码完成后再释放画布。
      bytes = await canvasBytes(canvas, format === "png" ? "png" : "jpg");
    } finally {
      canvas.width = 0;
    }

    signal.throwIfAborted();
    total += bytes.byteLength;

    if (total > 120 * 1024 * 1024) {
      throw new Error("本批次扫描结果超过 120 MB，请分批处理或改用 JPG。");
    }

    if (pdf) {
      // eslint-disable-next-line no-await-in-loop -- PDF 页面顺序与列表一致。
      await addPage(pdf, bytes);
    } else if (count === 1) {
      return bytes;
    } else {
      files[`扫描件-${String(index + 1).padStart(3, "0")}.${format}`] = bytes;
    }
  }

  signal.throwIfAborted();

  if (pdf) {
    return pdf.save();
  }

  const {
    zipSync
  } = await import("fflate");

  return zipSync(files, {
    level: 0
  });
}
