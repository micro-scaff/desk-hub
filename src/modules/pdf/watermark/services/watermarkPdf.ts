/**
 * 按页面比例复用水印图层，在取消或完成编码后释放临时画布。
 */
import {
  degrees
} from "pdf-lib";
import type {
  PDFDocument,
  PDFImage
} from "pdf-lib";

import {
  encodeTemporaryCanvas,
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";
import {
  paintWatermark
} from "@/shared/utils/watermark";
import type {
  IWatermark
} from "@/shared/utils/watermark";
import type {
  IOfficeTask
} from "@/shared/office/types";

import visiblePageBox from "../utils/visiblePageBox";

/**
 * 将水印叠加到透明图层，保留原有的文字、图片和矢量内容。
 * @param pdf 待处理的文档。
 * @param pages 要添加水印的页码。
 * @param mark 水印内容和样式。
 * @param task 进度和取消信号。
 * @returns 带水印的 PDF 数据。
 */
export default async function watermarkPdf(pdf: PDFDocument, pages: number[], mark: IWatermark, task: IOfficeTask): Promise<Uint8Array> {
  const layers = new Map<string, PDFImage>();

  for (const [
    index,
    number
  ] of pages.entries()) {
    task.signal.throwIfAborted();
    task.progress(`正在添加水印 ${index + 1} / ${pages.length} 页`);
    const page = pdf.getPage(number - 1);

    const {
      x, y, width, height
    } = visiblePageBox(page);

    const angle = (page.getRotation().angle % 360 + 360) % 360;

    const swapped = angle === 90 || angle === 270;

    const w = swapped ? height : width;

    const h = swapped ? width : height;

    const ratio = 2048 / Math.max(w, h);

    const key = `${Math.round(w * ratio)}-${Math.round(h * ratio)}`;

    let stamp = layers.get(key);

    // 页面长宽比一致时复用已嵌入的图层，避免文件体积随页数线性增长。
    if (!stamp) {
      const canvas = createSurface(Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)));

      paintWatermark(getCanvasContext(canvas), {
        x: 0,
        y: 0,
        width: canvas.width,
        height: canvas.height
      }, mark);
      // eslint-disable-next-line no-await-in-loop -- 同一时刻只编码一个图层。
      stamp = await pdf.embedPng(await encodeTemporaryCanvas(canvas, "png", task.signal));
      task.signal.throwIfAborted();
      layers.set(key, stamp);
    }

    // 反向抵消页面自身的旋转，让用户拖动的位置与最终阅读方向一致。
    page.drawImage(stamp, {
      x: x + (angle === 90 || angle === 180 ? width : 0),
      y: y + (angle === 180 || angle === 270 ? height : 0),
      width: w,
      height: h,
      rotate: degrees(angle)
    });
  }

  task.signal.throwIfAborted();

  return pdf.save();
}
