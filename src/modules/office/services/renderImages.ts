import type {
  PDFDocumentProxy
} from "pdfjs-dist";

import {
  canvasBytes,
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";
import {
  renderPage
} from "@/shared/utils/pdf";

import type {
  IOfficeOptions,
  IOfficeTask
} from "../types";

type TEmit = (suffix: string, bytes: Uint8Array) => Promise<void>;

interface IStrip {
  canvas: HTMLCanvasElement;
  heights: number[];
}

/** 先读页面比例，再按画布上限等宽拼接，避免同时持有多张超清页面。 */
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
    throw new Error("长图尺寸过大，请减少页数或选择逐页导出。");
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

/** 每页渲染完成立即编码或复制到长图，回收画布后再加载下一页。 */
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
      task.progress(`正在生成第 ${index + 1} / ${pages.length} 页`);

      /* eslint-disable no-await-in-loop -- 逐页输出以控制内存并保持选页顺序。 */
      const page = await pdf.getPage(number);

      let canvas: HTMLCanvasElement | undefined;

      try {
        task.signal.throwIfAborted();
        const target = strip ? Math.max(strip.canvas.width, strip.heights[index]) : edge;

        canvas = await renderPage(page, target, Infinity);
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
      await emit(`-长图.${format}`, bytes);
    }
  } finally {
    if (strip) {
      strip.canvas.width = 0;
    }
  }
}
