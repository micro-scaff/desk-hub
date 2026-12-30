import {
  PageSizes
} from "pdf-lib";
import type {
  PDFDocument
} from "pdf-lib";

import {
  encodeTemporaryCanvas,
  decodeImage
} from "@/shared/utils/image";

/**
 * 按当前方向将图片居中添加为一页，并及时回收中间像素数据。
 * @param pdf 目标 PDF。
 * @param file 原始图片。
 * @param a4 是否使用 A4 纸张。
 * @param turns 顺时针旋转的直角数。
 * @param signal 当前转换任务的取消信号。
 * @returns {Promise<void>} 图片嵌入并绘制到新增的 PDF 页面后完成。
 */
export default async function addImage(pdf: PDFDocument, file: File, a4: boolean, turns = 0, signal?: AbortSignal): Promise<void> {
  signal?.throwIfAborted();
  const canvas = await decodeImage(file, turns);

  // 浏览器解码时已处理照片方向。PNG 透明层保留，照片使用 JPEG 控制文件体积。
  const jpg = file.type === "image/jpeg" || file.type === "image/jpg";

  const bytes = await encodeTemporaryCanvas(canvas, jpg ? "jpg" : "png", signal);

  const image = jpg ? await pdf.embedJpg(bytes) : await pdf.embedPng(bytes);

  // pdf-lib 默认等到保存才嵌入，逐页完成可提前释放 PNG 解码后的颜色与透明度数据。
  await image.embed();
  signal?.throwIfAborted();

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
