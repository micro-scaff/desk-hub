import {
  app
} from "electron";
import type {
  BrowserWindow
} from "electron";

import resetRequest from "./resetRequest";
import relaunch from "./relaunch";
import validateRoot from "./validateRoot";

/**
 * 只允许主窗口顶层页面提交一次重置，沿用录屏收尾和文档任务的正常退出流程。
 * @param main 主窗口。
 * @returns {void} 无返回值。
 */
export default function registerReset(main: BrowserWindow): void {
  const web = main.webContents;

  let pending = false;

  web.ipc.handle("settings:reset", (event, clearPets: unknown) => {
    if (main.isDestroyed() || event.sender !== web || event.senderFrame !== web.mainFrame || typeof clearPets !== "boolean" || pending) {
      throw new Error("无效的应用重置请求。");
    }

    const root = app.getPath("userData");

    validateRoot(root);
    resetRequest.save(root, clearPets);
    pending = true;

    try {
      relaunch();
    } catch (error) {
      pending = false;
      resetRequest.remove(root);

      throw error;
    }
  });
}
