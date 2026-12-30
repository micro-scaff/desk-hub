import {
  PDFDocument
} from "pdf-lib";

import copyPages from "@/shared/pdf/utils/copyPages";

import type {
  IOfficeOutput
} from "../types";

/**
 * 导出 Word 或 PPT 的排版结果，整份导出保留书签和矢量内容，指定页码时才重组。
 */
const pdfOutput: IOfficeOutput = {
  kind: "pdf",
  async render(item, pages, _options, task, emit) {
    const bytes = new Uint8Array(await item.file.arrayBuffer());

    task.signal.throwIfAborted();
    const result = item.range.trim() ? await copyPages(await PDFDocument.load(bytes), pages) : bytes;

    await emit(".pdf", result);
  }
};

export default pdfOutput;
