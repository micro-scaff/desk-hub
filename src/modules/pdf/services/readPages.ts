import {
  Util
} from "pdfjs-dist";
import type {
  PDFPageProxy
} from "pdfjs-dist";

import {
  canvasBytes
} from "@/shared/utils/image";
import {
  renderPage
} from "@/shared/utils/pdf";
import withPdf from "@/shared/utils/pdf/withPdf";

import type {
  IRunContext,
  ITextPage,
  ITextRun
} from "../types";
import {
  normalizeText,
  textRows
} from "../utils";

async function extractRuns(page: PDFPageProxy): Promise<ITextRun[]> {
  const viewport = page.getViewport({
    scale: 1
  });

  const {
    items
  } = await page.getTextContent();

  const runs: ITextRun[] = [];

  for (const item of items) {
    if (!("str" in item) || !item.str.trim()) {
      continue;
    }

    // 兼容裁边和旋转页。PDF.js 的原坐标以页面左下角为基准。
    const matrix = Util.transform(viewport.transform, item.transform);

    runs.push({
      text: normalizeText(item.str.trim()),
      x: matrix[4],
      y: matrix[5],
      height: item.height,
      width: item.width
    });
  }

  return runs;
}

async function scan(page: PDFPageProxy, signal: AbortSignal, table: boolean): Promise<string[][]> {
  const canvas = await renderPage(page, 2200);

  let bytes: Uint8Array;

  try {
    signal.throwIfAborted();
    bytes = await canvasBytes(canvas);
  } finally {
    canvas.width = 0;
  }

  signal.throwIfAborted();
  const text = await window.deskHub.recognize(bytes);

  signal.throwIfAborted();
  const rows = text.trim().split(/\r?\n/).filter(Boolean);

  // 扫描件识别结果没有原始坐标，只能用识别出的空白分列。
  return rows.map(line => {
    return table ? line.split(/\s+/) : [
      line
    ];
  });
}

export default async function readPages(file: File, pages: number[], forceScan: boolean, table: boolean, task: IRunContext): Promise<ITextPage[]> {
  const results: ITextPage[] = [];

  return withPdf(file, task.signal, async input => {
    for (const [
      i,
      number
    ] of pages.entries()) {
      task.signal.throwIfAborted();
      task.progress(`正在读取 ${i + 1} / ${pages.length} 页`);

      /* eslint-disable no-await-in-loop -- 每次只解码一页，及时清理该页字体和位图。 */
      const page = await input.getPage(number);

      try {
        task.signal.throwIfAborted();
        const runs = forceScan ? [] : await extractRuns(page);

        task.signal.throwIfAborted();
        const scanned = runs.length === 0;

        if (scanned) {
          task.progress(`正在识别第 ${number} 页`);
        }

        const rows = scanned ? await scan(page, task.signal, table) : textRows(runs, table);
        /* eslint-enable no-await-in-loop */

        results.push({
          number,
          rows,
          scanned
        });
      } finally {
        page.cleanup();
      }
    }

    if (results.every(result => {
      return result.rows.length === 0;
    })) {
      throw new Error("未检测到可用文字，请检查选中的页面。");
    }

    return results;
  });
}
