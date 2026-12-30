import {
  dialog
} from "electron";

import type History from "./History";
import config from "./config";
import outputDirectory from "./outputDirectory";

/**
 * 独立执行历史记录和自动保存，仅当关闭备份没有留下任何副本时要求重试。
 * @param history 截图历史。
 * @param png 已合成的选区或可编辑副本的底图。
 * @param action 本次输出操作。
 * @param draft 仅保留在内存的可编辑标注。
 * @param captured 是否来自普通截图浮层。
 * @returns 记录和保存后的完成信号。
 */
export default async function archiveOutput(
    history: History,
    png: Uint8Array,
    action: string,
    draft?: string,
    captured = false
): Promise<void> {
  const prefs = config.get();

  const recent = history.add(png, prefs.disk, prefs.days, draft);

  if (action === "draft") {
    await recent;

    return;
  }

  const triggers: readonly string[] = prefs.automatic;

  const automatic = triggers.includes(action) || (captured && action !== "quick" && action !== "saveAs" && triggers.includes("capture"));

  const [
    record,
    file
  ] = await Promise.allSettled([
    recent,
    automatic ? outputDirectory.save(png) : undefined
  ]);

  if (action === "backup" && record.status === "rejected" && (file.status === "rejected" || !file.value)) {
    throw new Error("未能备份截图，请检查磁盘空间。");
  }

  const errors = [];

  if (record.status === "rejected") {
    errors.push("无法写入截图历史，请检查磁盘空间。");
  } else if (!record.value) {
    errors.push("新截图已记录，部分旧历史暂时无法清理。");
  }

  if (file.status === "rejected") {
    errors.push("自动保存失败，请在设置中重新选择截图目录。");
  }

  if (errors.length > 0) {
    void dialog.showMessageBox({
      type: "warning",
      message: "截图保存与历史记录",
      detail: errors.join("\n")
    });
  }
}
