import type {
  IOfficeJob
} from "@/shared/office/types";
import type {
  TPdfJob,
  IPdfOptions,
  IQueueItem
} from "@/shared/pdf/types";
import rotatePages from "@/shared/pdf/utils/rotatePages";

import useDocumentState from "./useDocumentState";

interface IEdits extends IPdfOptions {
  pageTurns?: IQueueItem["pageTurns"];
}

/**
 * 复用已导入的文档、进度和取消信号，每种处理操作独立保留选页与旋转设置。
 * @param documents 全部 PDF 和当前选择。
 * @param input 合并时使用全部文件，其余操作只处理当前文档。
 * @param onChange 修改选项时清空旧结果。
 * @returns 当前操作对应的 PDF 工作区任务。
 */
export default function usePdfOperation(documents: IOfficeJob, input: "pdf" | "pdfs" = "pdf", onChange?: () => void): Exclude<TPdfJob, { input: "images" }> {
  const {
    current
  } = documents;

  const [
    options,
    setOptions,
    edits
  ] = useDocumentState<IEdits>(documents, {
    range: "",
    scan: false
  });

  const items = input === "pdfs" ? documents.items : (current ? [
    current
  ] : []);

  function reset(): void {
    documents.reset();
    onChange?.();
  }

  return {
    documents,
    input,
    items: items.map(item => {
      return {
        ...item,
        pageTurns: edits.get(item.id)?.pageTurns
      };
    }),
    options,
    progress: documents.progress,
    error: documents.error,
    busy: documents.busy,
    add: documents.add,
    perform: documents.perform,
    cancel: documents.cancel,
    setError: documents.setError,
    reset,
    update(next) {
      documents.reorder(next.map(item => {
        return item.id;
      }));
    },
    edit(values) {
      setOptions({
        ...options,
        ...values
      });
      reset();
    },
    rotate(id, pages, step) {
      if (current?.id !== id) {
        return;
      }

      const item = rotatePages({
        ...current,
        pageTurns: options.pageTurns
      }, pages, step);

      setOptions({
        ...options,
        pageTurns: item.pageTurns
      });
      reset();
    }
  };
}
