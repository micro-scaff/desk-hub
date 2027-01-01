/**
 * 调度办公文档导出，按目标保存单文件、目录或 ZIP。
 */
import t from "@/i18";
import createZip from "@/shared/utils/createZip";

import type {
  IOfficeItem,
  IOfficeOptions,
  IOfficeTask,
  IOfficeOutput
} from "../types";
import {
  exportPlan
} from "../utils";

/**
 * 单个结果另存为，多个结果可逐个写入所选目录或打包保存。
 * @param items 当前队列的文档与选页范围。
 * @param output 文档输出策略。
 * @param options 格式、布局和保存方式。
 * @param task 进度回调和取消信号。
 * @returns 是否已成功保存全部结果。
 */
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

  const archive = multiple && !folder ? await createZip(task.signal) : undefined;

  let size = 0;

  let saved = false;

  /**
   * 在写入压缩包前按原始文件字节数校验批次上限。
   * @param name 当前输出文件名。
   * @param bytes 当前文件的编码结果。
   * @returns {Promise<void>} 当前结果交给保存目标后完成。
   */
  async function write(name: string, bytes: Uint8Array): Promise<void> {
    task.signal.throwIfAborted();

    if (folder) {
      await office.write(folder, name, bytes);
    } else if (archive) {
      size += bytes.byteLength;

      if (size >= 240 * 1024 * 1024) {
        throw new Error(t("common:documentZipLimit"));
      }

      await archive.add(name, bytes);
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
      const prefix = t("common:documentProgress", {
        index: index + 1,
        total: plan.length
      });

      task.progress(prefix);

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

    if (!archive) {
      return saved;
    }

    task.signal.throwIfAborted();
    task.progress(t("common:creatingZip"));

    const suffix = t(asPdf ? "common:documentsZipSuffix" : "common:imagesZipSuffix");

    const bytes = await archive.finish();

    task.signal.throwIfAborted();

    return await office.save(`${plan[0].stem}-${suffix}.zip`, bytes);
  } finally {
    if (folder) {
      await office.endFolder(folder, saved);
    }
  }
}
