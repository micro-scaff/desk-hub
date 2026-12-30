import {
  app,
  ipcMain
} from "electron";

import initialize from "./initialize";
import resolveLanguage from "./resolveLanguage";

/**
 * 启动前读取操作系统首选语言，并提供只读语言查询通道。
 * @returns 语言初始化与查询通道注册完成的任务。
 */
export default async function prepareLanguage(): Promise<void> {
  const language = resolveLanguage(app.getPreferredSystemLanguages?.()[0] ?? app.getLocale());

  await initialize(language);
  ipcMain.handle("app:language", () => {
    return language;
  });
}
