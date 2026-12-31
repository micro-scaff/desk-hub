import {
  app,
  dialog,
  session
} from "electron";

import {
  rmSync
} from "node:fs";
import {
  join
} from "node:path";

import t from "@/i18";

import loginSettings from "../loginSettings";
import clearAppData from "./clearAppData";
import relaunch from "./relaunch";
import resetRequest from "./resetRequest";
import validateRoot from "./validateRoot";

async function finish(root: string, ready: Promise<void>): Promise<void> {
  const clearPets = resetRequest.read(root);

  if (clearPets === undefined) {
    return;
  }

  validateRoot(root);

  // 逻辑删除后 LevelDB 日志仍可能留有原值。只在取得单实例锁后、Chromium 打开数据库前移除。
  for (const folder of [
    "Local Storage",
    "Session Storage",
    "IndexedDB",
    "WebStorage",
    "Service Worker"
  ]) {
    rmSync(join(root, folder), {
      recursive: true,
      force: true,
      maxRetries: 3
    });
  }

  await ready;
  const profile = session.defaultSession;

  // 兼容版 Electron 需分别清除网页存储和网络缓存。
  if (typeof profile.clearData === "function") {
    await profile.clearData();
  } else {
    await profile.clearStorageData();
    await profile.clearCache();
  }

  await profile.clearAuthCache();
  await profile.clearCodeCaches({});

  if (app.isPackaged && (process.platform === "darwin" || process.platform === "win32")) {
    if (loginSettings() !== "disabled" && loginSettings(false) !== "disabled") {
      throw new Error("无法关闭开机启动。");
    }

    app.clearRecentDocuments();
  }

  await clearAppData(root, clearPets);
  resetRequest.remove(root);
}

/**
 * 旧进程已退出并释放文件后，在读取任何业务存档前完成重置。
 * @param ready Electron 和界面语言初始化完成的任务。
 * @param start 无需重置或清理成功时启动应用的回调。
 * @returns 用户选择退出时保留请求，供下次启动重试。
 */
export default async function startAfterReset(ready: Promise<void>, start: () => void): Promise<void> {
  try {
    await finish(app.getPath("userData"), ready);
  } catch (error) {
    await ready;
    console.error("重置应用失败", error);
    const {
      response
    } = await dialog.showMessageBox({
      type: "error",
      message: t("common:resetIncomplete"),
      detail: t("common:resetIncompleteHint"),
      buttons: [
        t("common:retryReset"),
        t("common:quitReset")
      ],
      defaultId: 0,
      cancelId: 1
    });

    if (response === 0) {
      relaunch();
    } else {
      app.quit();
    }

    return;
  }

  await ready;
  start();
}
