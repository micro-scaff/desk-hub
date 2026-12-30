import {
  useState
} from "react";

import {
  useImagePaste
} from "@/shared/hooks/useImagePaste";
import useDocumentTask from "@/shared/office/hooks/useDocumentTask";
import type {
  IQueueItem,
  TPdfJob
} from "@/shared/pdf/types";

import readImages from "../services/readImages";

/**
 * 图片转 PDF 的粘贴和文件队列。整批校验后再追加，每张图片对应一页。
 * @param active 当前工具是否可以接收粘贴。
 * @returns 可排序、旋转并导出 PDF 的图片队列。
 */
export default function useImageQueue(active: boolean): TPdfJob {
  const [
    items,
    setItems
  ] = useState<IQueueItem[]>([]);

  const task = useDocumentTask();

  const {
    paste, cancel: cancelPaste
  } = useImagePaste(active && !task.busy, ({
    blob, name
  }) => {
    void add([
      new File([
        blob
      ], name, {
        type: blob.type
      })
    ]);
  }, task.setError);

  function add(files: File[]): Promise<void> {
    cancelPaste();

    return task.perform(async ({
      signal
    }) => {
      const added = await readImages(files, signal);

      signal.throwIfAborted();
      setItems(previous => {
        return [
          ...previous,
          ...added
        ];
      });
    });
  }

  return {
    ...task,
    input: "images",
    items,
    add,
    paste,
    update(next) {
      if (next.length < items.length) {
        cancelPaste();
      }

      setItems(next);
      task.reset();
    }
  };
}
