/**
 * 统一装配四个文字工具的后台入口，仅在大文本首次计算时加载规则及本地翻译。
 */
import i18next from "i18next";

import initialize from "@/i18/initialize";
import checkIds from "@/modules/id-check/services/checkIds";
import cleanText from "@/modules/text-clean/services/cleanText";
import extractFields from "@/modules/text-extract/services/extractFields";
import maskFields from "@/modules/text-mask/services/maskFields";
import type ITextJob from "@/shared/utils/text/ITextJob";

const processors: Partial<Record<ITextJob["id"], typeof cleanText>> = {
  "id-check": checkIds,
  "text-clean": cleanText,
  "text-extract": extractFields,
  "text-mask": maskFields
};

/**
 * 按请求语言运行与主线程一致的规则。失败时让页面回退到同步处理。
 * @param event 原文、选项和语言的同一份快照。
 * @returns 完成结果回传后结束的任务。
 */
async function processJob(event: MessageEvent<ITextJob>): Promise<void> {
  const {
    id, input, selected, language
  } = event.data;

  try {
    if (i18next.language !== language || !i18next.isInitialized) {
      await initialize(language);
    }

    postMessage(processors[id]?.(input, selected));
  } catch {
    postMessage(undefined);
  }
}

addEventListener("message", processJob);
