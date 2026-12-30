import {
  initReactI18next
} from "react-i18next";

import {
  use as registerPlugin
} from "i18next";

import initialize from "./initialize";
import resolveLanguage from "./resolveLanguage";

/**
 * 从主进程读取统一语言，在页面首次渲染前完成本地翻译加载。
 * @returns 渲染页面的翻译资源就绪后完成的任务。
 */
export default async function prepareRendererLanguage(): Promise<void> {
  const language = await Promise.resolve(window.deskHub.language?.() ?? navigator.language).catch(() => {
    return resolveLanguage(navigator.language);
  });

  registerPlugin(initReactI18next);
  const resolved = resolveLanguage(language);

  await initialize(resolved);
  document.documentElement.lang = resolved;
}
