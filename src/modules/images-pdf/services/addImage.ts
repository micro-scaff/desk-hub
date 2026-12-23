import {
  PageSizes
} from "pdf-lib";
import type {
  PDFDocument
} from "pdf-lib";

import {
  canvasBytes,
  decodeImage
} from "@/shared/utils/image";

export default async function addImage(pdf: PDFDocument, file: File, a4: boolean, turns = 0): Promise<void> {
  const canvas = await decodeImage(file, turns);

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
