import {
  PDFDocument
} from "pdf-lib";

import type {
  IOfficeOutput
} from "@/shared/office/types";
import copyPages from "@/shared/pdf/utils/copyPages";

/** 整份导出直接保留原 PDF 的书签和矢量内容，指定页码时才重组。 */
const selectPdf: IOfficeOutput = {
  kind: "pdf",
  async render(item, pages, _options, _task, emit) {
    const bytes = new Uint8Array(await item.file.arrayBuffer());

    const result = item.range.trim() ? await copyPages(await PDFDocument.load(bytes), pages) : bytes;

    await emit(".pdf", result);
  }
};

export default selectPdf;
