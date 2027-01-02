/**
 * 在庭院与现有桌面浮层之间同步临时猫咪预览，不读写宠物档案。
 */
import {
  ipcMain
} from "electron";
import type {
  BrowserWindow
} from "electron";

import onDocumentNavigation from "@/platform/windows/onDocumentNavigation";

import type IAvatarProps from "../../../contracts/IAvatarProps";

/**
 * 只允许主窗口选择成长阶段，桌面浮层每次订阅时重新获取当前值。
 * @param main 庭院所在的主窗口。
 * @param desktop 获取当前桌面浮层，不创建窗口。
 * @param enabled 查询宠物工具是否启用。
 * @returns 停用工具时清空预览的方法。
 */
export default function registerCatPreview(main: BrowserWindow, desktop: () => BrowserWindow | undefined, enabled: () => boolean): () => void {
  const contents = main.webContents;

  let stage: IAvatarProps["stage"] | null = null;

  /**
   * 通过同一频道顺序推送初始值和更新，避免旧的查询结果覆盖新阶段。
   * @returns {void} 无返回值。
   */
  function publish(): void {
    const win = desktop();

    if (win && !win.isDestroyed()) {
      try {
        win.webContents.send("pets:catPreview", stage);
      } catch (error) {

        // 浮层重载时发送可能失败，重新订阅后会收到最新值。
        console.warn(error);
      }
    }
  }

  /**
   * 庭院会话失效时立即恢复猫咪实际外观及年龄。
   * @returns {void} 无返回值。
   */
  function clear(): void {
    if (stage === null) {
      return;
    }

    stage = null;
    publish();
  }

  contents.ipc.on("pets:previewCat", (event, value: IAvatarProps["stage"] | null) => {
    if (!enabled() || main.isDestroyed() || event.sender !== contents || event.senderFrame !== contents.mainFrame || stage === value) {
      return;
    }

    if ([
      null,
      0,
      1,
      2
    ].includes(value)) {
      stage = value;
      publish();
    }
  });
  ipcMain.handle("pets:syncCatPreview", ({
    sender
  }) => {
    if (enabled() && sender === desktop()?.webContents) {
      publish();
    }
  });
  onDocumentNavigation(contents, clear);
  contents.on("render-process-gone", clear);
  contents.once("destroyed", clear);

  return clear;
}
