import {
  zipSync
} from "fflate";

import type {
  IOfficeItem,
  IOfficeOptions,
  IOfficeTask,
  IOfficeOutput
} from "../types";
import {
  exportPlan
} from "../utils";

/** 单个结果另存为，多个结果可流式写入所选目录，或一次性保存 ZIP。 */
export default async function exportOffice(items: IOfficeItem[], output: IOfficeOutput, options: IOfficeOptions, task: IOfficeTask): Promise<boolean> {
  task.signal.throwIfAborted();
  const plan = exportPlan(items);

  const asPdf = output.kind === "pdf";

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

      // eslint-disable-next-line no-await-in-loop -- 按文档依次处理，避免同时持有多个 PDF 的解码资源。
      await output.render(item, pages, options, {
        signal: task.signal,
        progress(message) {
          task.progress(`${prefix} · ${message}`);
        }
      }, (suffix, bytes) => {
        return write(stem + suffix, bytes);
      });
    }

    if (folder) {
      task.signal.throwIfAborted();
      saved = true;
    }

    if (!multiple || folder) {
      return saved;
    }

    task.signal.throwIfAborted();
    task.progress("正在打包…");

    return await office.save(`${plan[0].stem}-${asPdf ? "文档" : "图片"}.zip`, zipSync(entries, {
      level: 0
    }));
  } finally {
    if (folder) {
      await office.endFolder(folder, saved);
    }
  }
}
