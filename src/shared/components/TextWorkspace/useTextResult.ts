/**
 * 计算当前原文和选项的结果，阻止过期内容进入结果框、复制或保存流程。
 */
import {
  use,
  useEffect,
  useMemo,
  useState
} from "react";
import {
  useTranslation
} from "react-i18next";

import createTextQueue from "@/shared/utils/text/createTextQueue";
import type ITextJob from "@/shared/utils/text/ITextJob";
import type ITextResult from "@/shared/utils/text/ITextResult";

import TextWorkerContext from "./TextWorkerContext";

interface ICompleted {
  job: ITextJob;
  result: ITextResult;
}

/**
 * 小文本同步计算，大文本只接收与当前输入快照一致的结果。
 * @param input 原始文本。
 * @param selected 当前选择的处理选项。
 * @param processText 本工具原有的处理函数，也用于线程不可用时回退。
 * @returns 可展示和导出的当前结果。计算期间正文为空，沿用原有的空结果操作限制。
 */
export default function useTextResult(
    input: string,
    selected: ReadonlySet<string>,
    processText: (text: string, options: ReadonlySet<string>) => ITextResult
): ITextResult & { resultPlaceholder: string } {
  const {
    t, i18n
  } = useTranslation("common", {
    bindI18nStore: "added removed"
  });

  const {
    id, createWorker
  } = use(TextWorkerContext) ?? {};

  const queue = useMemo(() => {
    return createWorker && createTextQueue(createWorker);
  }, [
    createWorker
  ]);

  const [
    completed,
    setCompleted
  ] = useState<ICompleted>();

  const {
    job, immediate, emptyHint
  } = useMemo(() => {
    const placeholder = t(input ? "common:noTextResults" : "common:resultsAppearHereAsYouEnterText");

    if (!id || !queue || input.length < 64 * 1024) {
      return {
        emptyHint: placeholder,
        immediate: processText(input, selected)
      };
    }

    return {
      emptyHint: placeholder,
      job: {
        id,
        input,
        selected,
        language: i18n.language
      }
    };
  }, [
    id,
    queue,
    input,
    selected,
    processText,
    t,
    i18n.language
  ]);

  useEffect(() => {
    return queue?.close;
  }, [
    queue
  ]);

  useEffect(() => {
    if (!job || !queue) {
      queue?.close();

      return;
    }

    queue.submit({
      job,
      complete: result => {
        setCompleted({
          job,
          result: result ?? processText(job.input, job.selected)
        });
      }
    });
  }, [
    job,
    queue,
    processText
  ]);

  // 在渲染阶段校验快照，即使旧任务恰好在新一轮效果提交前完成也不会暴露旧正文。
  if (completed && completed.job !== job) {
    setCompleted(undefined);
  }

  const result = immediate ?? (completed?.job === job ? completed?.result : undefined);

  if (!result) {
    return {
      output: "",
      summary: t("common:loading"),
      resultPlaceholder: t("common:loading")
    };
  }

  return {
    ...result,
    resultPlaceholder: input ? (result.emptyHint ?? emptyHint) : emptyHint
  };
}
