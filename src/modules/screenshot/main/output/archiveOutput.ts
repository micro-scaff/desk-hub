import {
  dialog
} from "electron";

import type History from "./History";
import config from "./config";
import outputDirectory from "./outputDirectory";

/** 用户请求的复制、保存等已完成。历史和自动保存独立失败时不重试原动作。 */
export default async function archiveOutput(
    history: History,
    png: Uint8Array,
    action: string,
    draft?: string
): Promise<void> {
  const prefs = config.get();

  const recent = history.add(png, prefs.disk, prefs.days, draft);

  if (action === "draft") {
    await recent;

    return;
  }

  const triggers: readonly string[] = prefs.automatic;

  const [
    record,
    file
  ] = await Promise.allSettled([
    recent,
    triggers.includes(action) ? outputDirectory.save(png) : undefined
  ]);

  const errors = [];

  if (record.status === "rejected") {
    errors.push("无法写入截图历史，请检查磁盘空间。");
  }

  if (file.status === "rejected") {
    errors.push("自动保存失败，请在设置中重新选择截图目录。");
  }

  if (errors.length > 0) {
    void dialog.showMessageBox({
      type: "warning",
      message: "部分截图未能保存",
      detail: errors.join("\n")
    });
  }
}
