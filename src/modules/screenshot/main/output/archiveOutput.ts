import {
  dialog
} from "electron";

import type History from "./History";
import config from "./config";
import outputDirectory from "./outputDirectory";

/**
 * 优先记录已落盘的文件，只有没有保存路径时才缓存成图。
 * @param history 本机历史。
 * @param png 选区合成图。
 * @param action 输出动作。
 * @param draft 仅供内存副本使用的标注数据。
 * @param captured 是否来自普通截图浮层。
 * @param saved 主进程已完成的快存、另存或滚动截图路径。
 * @returns 写入完成或提示已提交的信号。
 */
export default async function archiveOutput(
    history: History,
    png: Uint8Array,
    action: string,
    draft?: string,
    captured = false,
    saved?: string
): Promise<void> {
  if (action === "draft") {
    await history.add(png, undefined, draft);

    return;
  }

  const triggers: readonly string[] = config.get().automatic;

  const automatic = triggers.includes(action) || (captured && action !== "quick" && triggers.includes("capture"));

  let path = saved;

  let warning = "";

  if (!path && automatic) {
    try {
      path = await outputDirectory.save(png);
    } catch {
      warning = "自动保存失败，已将图片保留在截图缓存中。请在设置中检查保存目录。";
    }
  }

  try {
    if (!(await history.add(png, path))) {
      warning += "当前截图已备份，部分旧缓存暂时无法清理。下次启动或写入缓存时将重试。";
    }
  } catch {
    if (!path && action === "backup") {

      // 没有其他副本时保留浮层，用户可重试、另存或主动放弃。
      throw new Error("未能备份截图，请检查磁盘空间。");
    }

    warning = path
      ? "图片已保存，但未能写入截图历史。"
      : "无法保存截图历史，请检查保存目录与磁盘空间。";
  }

  if (warning) {
    void dialog.showMessageBox({
      type: "warning",
      message: "截图保存与历史记录",
      detail: warning
    });
  }
}
