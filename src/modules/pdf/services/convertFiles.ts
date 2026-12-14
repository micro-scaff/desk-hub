import type {
  IPdfOptions,
  IQueueItem,
  IRunContext,
  TPdfMode
} from "../types";
import {
  pageNumbers
} from "../utils";
import loadPdf from "./loadPdf";
import mergeFiles from "./mergeFiles";
import splitFile from "./splitFile";
import watermarkPdf from "./watermarkPdf";

interface IFileResult {
  bytes: Uint8Array;
  name: string;
}

/** 文字结果在页面中预览，其他格式直接交给系统保存对话框。 */
export default async function convertFiles(mode: TPdfMode, items: IQueueItem[], options: IPdfOptions, task: IRunContext): Promise<IFileResult | string> {
  const [
    first
  ] = items;

  const {
    file, pages
  } = first;

  const name = file.name.replace(/\.[^.]+$/, "");

  if (mode === "images-pdf" || mode === "pdf-merge") {
    const files = items.map(item => {
      return item.file;
    });

    const images = mode === "images-pdf";

    const bytes = await mergeFiles(files, images, options.a4, task);

    return {
      bytes,
      name: `${name}-${images ? "图片" : "合并"}.pdf`
    };
  }

  const selected = pageNumbers(options.range, pages);

  if (mode === "pdf-split") {
    const bytes = await splitFile(await loadPdf(file), selected, options.individual, task);

    return {
      bytes,
      name: `${name}-拆分.${options.individual ? "zip" : "pdf"}`
    };
  }

  if (mode === "pdf-watermark") {
    if (!options.mark) {
      throw new Error("请先设置水印。");
    }

    const bytes = await watermarkPdf(await loadPdf(file), selected, options.mark, task);

    return {
      bytes,
      name: `${name}-水印.pdf`
    };
  }

  const {
    default: readPages
  } = await import("./readPages");

  const text = await readPages(file, selected, options.scan, mode === "pdf-excel", task);

  task.signal.throwIfAborted();
  task.progress("正在整理文字…");

  if (mode === "pdf-word") {
    const {
      default: writeWord
    } = await import("./writeWord");

    return {
      bytes: await writeWord(text),
      name: `${name}.docx`
    };
  }

  if (mode === "pdf-excel") {
    const {
      default: writeExcel
    } = await import("./writeExcel");

    return {
      bytes: await writeExcel(text),
      name: `${name}.xlsx`
    };
  }

  return text.map(page => {
    return page.rows.map(row => {
      return row.join("\t");
    }).join("\n");
  }).join("\n\n");
}
