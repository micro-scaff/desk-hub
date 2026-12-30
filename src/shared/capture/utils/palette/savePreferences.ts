import type IPreferences from "./IPreferences";
import parsePreferences from "./parsePreferences";
import preferencesKey from "./preferencesKey";

/**
 * 校验标注偏好，内容变化时写入本地存储并通知主进程和当前窗口。
 * @param next 准备保存的调色板、笔宽和各工具画笔设置。
 * @returns 本地保存成功或内容未变化时为真，不等待主进程同步结果。
 */
export default function savePreferences(next: IPreferences): boolean {
  try {
    const value = parsePreferences(next);

    const encoded = JSON.stringify(value);

    if (localStorage.getItem(preferencesKey) === encoded) {
      return true;
    }

    localStorage.setItem(preferencesKey, encoded);
    void window.deskHub.savePalette(value).catch(() => {
      return console.warn("标注偏好仅保存在本机。");
    });
    window.dispatchEvent(new Event(preferencesKey));

    return true;
  } catch {
    return false;
  }
}
