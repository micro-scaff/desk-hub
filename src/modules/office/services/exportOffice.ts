import {
  zipSync
} from "fflate";
import {
  PDFDocument
} from "pdf-lib";

import type {
  IOfficeItem,
  IOfficeOptions,
  IOfficeTask,
  TOfficeMode
} from "../types";
import {
  exportPlan
} from "../utils";
import renderImages from "./renderImages";

/** 整份导出直接保留原 PDF 的书签、矢量文字等信息，指定页码时才重组页面。 */
async function selectPdf(item: IOfficeItem, pages: number[]): Promise<Uint8Array> {
  const bytes = new Uint8Array(await item.file.arrayBuffer());

  if (!item.range.trim()) {
    return bytes;
  }

  const source = await PDFDocument.load(bytes);

  const pdf = await PDFDocument.create();

  const copies = await pdf.copyPages(source, pages.map(page => {
    return page - 1;
  }));

  for (const page of copies) {
    pdf.addPage(page);
  }

  return pdf.save();
}

/** 单个结果另存为，多个结果可流式写入所选目录，或一次性保存 ZIP。 */
export default async function exportOffice(items: IOfficeItem[], mode: TOfficeMode, options: IOfficeOptions, task: IOfficeTask): Promise<boolean> {
  task.signal.throwIfAborted();
  const plan = exportPlan(items);

  const asPdf = mode === "word-pdf";

  const multiple = plan.length > 1 || (!asPdf && !options.long && plan[0].pages.length > 1);

  const {
    office
  } = window.deskHub;

  const folder = multiple && options.folder ? await office.beginFolder() : undefined;

  if (folder === null) {
    return false;
  }

  const entries: Record<string, Uint8Array> = {};

  let size = 0;

  let saved = false;

  async function write(name: string, bytes: Uint8Array): Promise<void> {
    task.signal.throwIfAborted();

    if (folder) {
      await office.write(folder, name, bytes);
    } else if (multiple) {
      size += bytes.byteLength;

      if (size >= 240 * 1024 * 1024) {
        throw new Error("ZIP 内容超过 240 MB，请改用文件夹导出。");
      }

      entries[name] = bytes;
    } else {
      saved = await office.save(name, bytes);
    }
  }

  try {
    for (const [
      index,
      {
        item, stem, pages
      }
    ] of plan.entries()) {
      task.signal.throwIfAborted();
      const prefix = `文档 ${index + 1} / ${plan.length}`;

      task.progress(`${prefix} · 正在处理…`);

      /* eslint-disable no-await-in-loop -- 按文档依次处理，避免同时持有多个 PDF 的解码资源。 */
      if (asPdf) {
        await write(`${stem}.pdf`, await selectPdf(item, pages));
      } else {
        const {
          default: withPdf
        } = await import("@/shared/utils/pdf/withPdf");

        await withPdf(item.file, task.signal, pdf => {
          return renderImages(pdf, pages, options, {
            signal: task.signal,
            progress(message) {
              task.progress(`${prefix} · ${message}`);
            }
          }, (suffix, bytes) => {
            return write(stem + suffix, bytes);
          });
        });
      }
      /* eslint-enable no-await-in-loop */
    }

    if (!multiple || folder) {
      return Boolean(folder) || saved;
    }

    task.signal.throwIfAborted();
    task.progress("正在打包…");

    return await office.save(`${plan[0].stem}-${asPdf ? "文档" : "图片"}.zip`, zipSync(entries, {
      level: 0
    }));
  } finally {
    if (folder) {
      await office.endFolder(folder);
    }
  }
}
