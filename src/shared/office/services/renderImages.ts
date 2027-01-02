/**
 * 按用户选页渲染独立图片或长图，导出取消时停止 PDF.js 的当前绘制。
 */
import type {
  PDFDocumentProxy
} from "pdfjs-dist";

import t from "@/i18";
import {
  canvasBytes,
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";
import {
  renderPage
} from "@/shared/pdf/utils";

import type {
  IOfficeOptions,
  IOfficeTask
} from "../types";

type TEmit = (suffix: string, bytes: Uint8Array) => Promise<void>;

interface IStrip {
  canvas: HTMLCanvasElement;
  heights: number[];
}

/**
 * 先读页面比例，再按画布上限等宽拼接，避免同时持有多张超清页面。
 * @param pdf 已打开的 PDF 文档。
 * @param pages 按拼接顺序排列的页码。
 * @param edge 目标页面的长边像素上限。
 * @param signal 页面读取的取消信号。
 * @returns 长图画布及每页分配的像素高度。
 */
async function prepareStrip(pdf: PDFDocumentProxy, pages: number[], edge: number, signal: AbortSignal): Promise<IStrip> {
  const ratios: number[] = [];

  let total = 0;

  let tallest = 1;

  for (const number of pages) {
    signal.throwIfAborted();

    // eslint-disable-next-line no-await-in-loop -- 顺序读取页面元数据，避免批量加载全部页面。
    const page = await pdf.getPage(number);

    try {
      signal.throwIfAborted();
      const view = page.getViewport({
        scale: 1
      });

      const ratio = view.height / view.width;

      ratios.push(ratio);
      tallest = Math.max(tallest, ratio);
      total += ratio;
    } finally {
      page.cleanup();
    }
  }

  // 为每页的整数取整留出一个像素。保持与 createSurface 的长边、总像素限制一致。
  let width = Math.floor(Math.min(edge / tallest, (16_384 - pages.length) / total, Math.sqrt(40_000_000 / total)));

  while (width > 0 && width * (total * width + pages.length) > 40_000_000) {
    width--;
  }

  if (width < 1 || !Number.isFinite(width)) {
    throw new Error(t("common:documentStripTooLarge"));
  }

  const heights = ratios.map(ratio => {
    return Math.max(1, Math.round(ratio * width));
  });

  const height = heights.reduce((sum, value) => {
    return sum + value;
  }, 0);

  return {
    canvas: createSurface(width, height, "#fff"),
    heights
  };
}

/**
 * 每页渲染完成后立即编码或拼接，回收画布后再加载下一页。
 * @param pdf 已打开的排版结果或原始 PDF。
 * @param pages 按输出次序排列的源页码。
 * @param options 图片格式、尺寸和布局。
 * @param task 进度回调和取消信号。
 * @param emit 接收每个输出文件的名称后缀与图片内容。
 * @returns {Promise<void>} 全部选页编码并交给输出回调后完成。
 */
export default async function renderImages(pdf: PDFDocumentProxy, pages: number[], options: IOfficeOptions, task: IOfficeTask, emit: TEmit): Promise<void> {
  const {
    edge, format, long
  } = options;

  const strip = long ? await prepareStrip(pdf, pages, edge, task.signal) : undefined;

  const digits = Math.max(3, String(pdf.numPages).length);

  let y = 0;

  try {
    for (const [
      index,
      number
    ] of pages.entries()) {
      task.signal.throwIfAborted();
      task.progress(t("common:renderingPage", {
        index: index + 1,
        total: pages.length
      }));

      /* eslint-disable no-await-in-loop -- 逐页输出以控制内存并保持选页顺序。 */
      const page = await pdf.getPage(number);

      let canvas: HTMLCanvasElement | undefined;

      try {
        task.signal.throwIfAborted();
        const target = strip ? Math.max(strip.canvas.width, strip.heights[index]) : edge;

        canvas = await renderPage(page, target, Infinity, task.signal);
        task.signal.throwIfAborted();

        if (strip) {
          const height = strip.heights[index];

          getCanvasContext(strip.canvas).drawImage(canvas, 0, y, strip.canvas.width, height);
          y += height;
        } else {
          const bytes = await canvasBytes(canvas, format);

          task.signal.throwIfAborted();
          await emit(`-${String(number).padStart(digits, "0")}.${format}`, bytes);
        }
      } finally {
        if (canvas) {
          canvas.width = 0;
        }

        page.cleanup();
      }
      /* eslint-enable no-await-in-loop */
    }

    if (strip) {
      const bytes = await canvasBytes(strip.canvas, format);

      task.signal.throwIfAborted();
      await emit(`-${t("common:longImageSuffix")}.${format}`, bytes);
    }
  } finally {
    if (strip) {
      strip.canvas.width = 0;
    }
  }
}
