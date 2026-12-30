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

  /**
   * 输出整份排版结果，指定范围时才复制所选页面。
   * @param item 包含排版结果文件和用户选页范围的文档。
   * @param pages 按输出顺序排列的源页码，从一开始。
   * @param _options 通用导出设置，PDF 输出无需图片参数。
   * @param task 读取文档后用于检查取消状态的任务。
   * @param emit 接收 PDF 后缀与生成的文件字节。
   * @returns {Promise<void>} PDF 交给输出队列后完成。
   */
  async render(item, pages, _options, task, emit) {
    const bytes = new Uint8Array(await item.file.arrayBuffer());

    task.signal.throwIfAborted();
    const result = item.range.trim() ? await copyPages(await PDFDocument.load(bytes), pages) : bytes;

    await emit(".pdf", result);
  }
};

export default pdfOutput;
