import {
  useState
} from "react";

import t from "@/i18";
import useDocumentTask from "@/shared/office/hooks/useDocumentTask";

import {
  queueItems
} from "../services";
import type {
  IQueueItem,
  TPdfJob
} from "../types";

/**
 * 为图片转 PDF 维护本地图片队列，导入成功后再批量追加。
 * @param input 图片输入标识。
 * @returns 可排序、旋转并导出 PDF 的图片队列。
 */
export default function usePdfJob(input: "images"): TPdfJob {
  const [
    items,
    setItems
  ] = useState<IQueueItem[]>([]);

  const task = useDocumentTask();

  function update(next: IQueueItem[]): void {
    setItems(next);
    task.reset();
  }

  return {
    ...task,
    input,
    items,
    update,
    add(files) {
      return task.perform(async ({
        signal, progress
      }) => {
        progress(t("common:reading"));
        const added = await queueItems(files, true, signal);

        signal.throwIfAborted();
        update([
          ...items,
          ...added
        ]);
      });
    }
  };
}
