import t from "@/i18";

import type {
  IOfficeItem,
  TOfficeSource
} from "../types";

/**
 * 用预览和导出共用的解析器在工作线程中读取页数。
 * @param file 待解析的 PDF 文件。
 * @param signal 本次文档读取的取消信号。
 * @returns 文档总页数。
 */
async function readPageCount(file: File, signal: AbortSignal): Promise<number> {
  const {
    default: withPdf
  } = await import("@/shared/pdf/utils/withPdf");

  try {
    return await withPdf(file, signal, async pdf => {
      return pdf.numPages;
    });
  } catch (error) {
    signal.throwIfAborted();

    if (error instanceof Error && error.name === "PasswordException") {
      throw new Error(t("common:pdfPasswordRequired"), {
        cause: error
      });
    }

    if (error instanceof Error && error.name === "InvalidPDFException") {
      throw new Error(t("common:invalidPdfDocument"), {
        cause: error
      });
    }

    throw error;
  }
}

/**
 * 仅 Word 和 PPT 需要启动本地排版进程。
 * @param source 待排版的 Office 文档。
 * @param id 标识本次转换任务的编号。
 * @param signal 本次转换的取消信号。
 * @returns 供后续预览和导出的 PDF 文件与页数。
 */
async function convert(source: File, id: string, signal: AbortSignal): Promise<Pick<IOfficeItem, "file" | "pages">> {
  const {
    PDFDocument: PdfDocument
  } = await import("pdf-lib");

  signal.throwIfAborted();
  const bytes = new Uint8Array(await source.arrayBuffer());

  signal.throwIfAborted();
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

  const pdf = await PdfDocument.load(result, {
    updateMetadata: false
  });

  return {
    pages: pdf.getPageCount(),
    file: new File([
      new Uint8Array(result)
    ], source.name.replace(/\.[^.]+$/, ".pdf"), {
      type: "application/pdf"
    })
  };
}

/**
 * 校验源文件并为队列准备可反复预览与导出的 PDF。
 * @param source 用户选择的原始文件。
 * @param format 工具接受的输入格式。
 * @param signal 本次导入的取消信号。
 * @returns 保留源文件名和独立页码范围的文档。
 */
export default async function openDocument(source: File, format: TOfficeSource, signal: AbortSignal): Promise<IOfficeItem> {
  signal.throwIfAborted();

  if (format === "PDF") {
    if (!(/\.pdf$/i).test(source.name) && source.type !== "application/pdf") {
      throw new Error(t("common:selectPdfFile"));
    }
  } else {
    const ppt = format === "PPT";

    if (!(ppt ? /\.pptx?$/i : /\.docx?$/i).test(source.name)) {
      throw new Error(ppt ? "请选择 PPT 或 PPTX 文件。" : "请选择 DOC 或 DOCX 文件。");
    }
  }

  if (source.size === 0 || source.size > 100 * 1024 * 1024) {
    throw new Error(t("common:documentSizeLimit"));
  }

  const id = crypto.randomUUID();

  const {
    file, pages
  } = format === "PDF" ? {
    file: source,
    pages: await readPageCount(source, signal)
  } : await convert(source, id, signal);

  signal.throwIfAborted();

  if (!Number.isSafeInteger(pages) || pages < 1) {
    throw new Error(t("common:noDocumentPages"));
  }

  return {
    id,
    name: source.name,
    pages,
    range: "",
    file
  };
}
