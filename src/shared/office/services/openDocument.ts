import {
  PDFDocument
} from "pdf-lib";

import type {
  IOfficeItem,
  TOfficeSource
} from "../types";

/** 预览和输出使用同一份排版结果。取消时只停止当前文档的本地转换进程。 */
export default async function openDocument(source: File, format: TOfficeSource, signal: AbortSignal): Promise<IOfficeItem> {
  signal.throwIfAborted();
  const ppt = format === "PPT";

  if (!(ppt ? /\.pptx?$/i : /\.docx?$/i).test(source.name)) {
    throw new Error(ppt ? "请选择 PPT 或 PPTX 文件。" : "请选择 DOC 或 DOCX 文件。");
  }

  if (source.size === 0 || source.size > 100 * 1024 * 1024) {
    throw new Error("文件不能为空，且不能超过 100 MB。");
  }

  const bytes = new Uint8Array(await source.arrayBuffer());

  signal.throwIfAborted();
  const id = crypto.randomUUID();

  const engine = window.deskHub.office;

  function cancel(): void {
    void engine.cancel(id).catch(() => {

      // 转换可能已结束，此时仍会丢弃迟到的结果。
    });
  }

  signal.addEventListener("abort", cancel);

  let result: Uint8Array;

  try {
    result = await engine.convert(id, source.name, bytes);
  } finally {
    signal.removeEventListener("abort", cancel);
  }

  signal.throwIfAborted();

  const pdf = await PDFDocument.load(result, {
    updateMetadata: false
  });

  const pages = pdf.getPageCount();

  if (!pages) {
    throw new Error("文档中没有可用页面。");
  }

  return {
    id,
    name: source.name,
    pages,
    range: "",
    file: new File([
      new Uint8Array(result)
    ], source.name.replace(/\.[^.]+$/, ".pdf"), {
      type: "application/pdf"
    })
  };
}
