import {
  PageSizes,
  PDFDocument
} from "pdf-lib";

import {
  canvasBytes,
  decodeImage
} from "@/shared/utils/image";

import type {
  IRunContext
} from "../types";
import loadPdf from "./loadPdf";

async function addImage(pdf: PDFDocument, file: File, a4: boolean): Promise<void> {
  const canvas = await decodeImage(file);

  // 浏览器解码时已处理照片方向。PNG 透明层保留，照片使用 JPEG 控制文件体积。
  const image = file.type === "image/jpeg"
    ? await pdf.embedJpg(await canvasBytes(canvas, "jpg"))
    : await pdf.embedPng(await canvasBytes(canvas));

  const {
    width, height
  } = image;

  // 原图模式以 96 dpi 换算为 PDF 点，超长图保持比例并限制页面边长。
  const ratio = Math.min(0.75, 14_400 / Math.max(width, height));

  const [
    short,
    long
  ] = PageSizes.A4;

  const pageWidth = a4 ? (width > height ? long : short) : width * ratio;

  const pageHeight = a4 ? (width > height ? short : long) : height * ratio;

  const margin = a4 ? 24 : 0;

  const size = image.scaleToFit(pageWidth - 2 * margin, pageHeight - 2 * margin);

  const page = pdf.addPage([
    pageWidth,
    pageHeight
  ]);

  page.drawImage(image, {
    ...size,
    x: (pageWidth - size.width) / 2,
    y: (pageHeight - size.height) / 2
  });
}

/** PDF 直接复制原始页，保留文字和矢量内容。图片则每张新建一页。 */
export default async function mergeFiles(files: File[], images: boolean, a4: boolean, task: IRunContext): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();

  for (const [
    index,
    file
  ] of files.entries()) {
    task.signal.throwIfAborted();
    task.progress(`正在处理第 ${index + 1} / ${files.length} 个文件`);

    /* eslint-disable no-await-in-loop -- 严格按队列顺序添加页面。 */
    if (images) {
      await addImage(pdf, file, a4);
    } else {
      const source = await loadPdf(file);

      const copied = await pdf.copyPages(source, source.getPageIndices());

      for (const page of copied) {
        pdf.addPage(page);
      }
    }
    /* eslint-enable no-await-in-loop */
  }

  task.signal.throwIfAborted();

  return pdf.save();
}
