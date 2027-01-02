/**
 * 逐页读取 PDF 文字层，按需渲染扫描页并交给本地 OCR。
 */
import {
  Util
} from "pdfjs-dist";
import type {
  PDFPageProxy
} from "pdfjs-dist";

import type {
  IOfficeTask
} from "@/shared/office/types";
import {
  canvasBytes
} from "@/shared/utils/image";
import withPdf from "@/shared/pdf/utils/withPdf";
import {
  renderPage
} from "@/shared/pdf/utils";

import type {
  ITextPage,
  ITextLayout,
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

/**
 * 渲染并识别单个扫描页，取消时中止绘制并回收画布。
 * @param page 当前 PDF 页面。
 * @param signal 文档任务的取消信号。
 * @param layout 表格列的还原策略。
 * @returns 按行和列排列的识别结果。
 */
async function scan(page: PDFPageProxy, signal: AbortSignal, layout?: ITextLayout): Promise<string[][]> {
  const canvas = await renderPage(page, 2200, 3, signal);

  let bytes: Uint8Array;

  try {
    signal.throwIfAborted();
    bytes = await canvasBytes(canvas);
  } finally {
    canvas.width = 0;
  }

  signal.throwIfAborted();
  const text = await window.deskHub.recognize(bytes, "pdf");

  signal.throwIfAborted();
  const rows = text.trim().split(/\r?\n/).filter(Boolean);

  return rows.map(line => {
    return layout ? layout.split(line) : [
      line
    ];
  });
}

function fromRuns(runs: ITextRun[], layout?: ITextLayout): string[][] {
  const rows = textRows(runs);

  if (layout) {
    return layout.columns(rows);
  }

  return rows.map(row => {
    return row.map(cell => {
      return cell.text;
    });
  });
}

/**
 * 按选定顺序读取文字层，必要时通过本地识别读取扫描页。
 * @param file 原始文档。
 * @param pages 需要读取的页码。
 * @param forceScan 是否强制执行文字识别。
 * @param task 进度和取消信号。
 * @param layout 表格列的还原策略。
 * @returns 各页的文本行。
 */
export default async function readPages(file: File, pages: number[], forceScan: boolean, task: IOfficeTask, layout?: ITextLayout): Promise<ITextPage[]> {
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

        const rows = scanned ? await scan(page, task.signal, layout) : fromRuns(runs, layout);
        /* eslint-enable no-await-in-loop */

        results.push({
          number,
          rows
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
