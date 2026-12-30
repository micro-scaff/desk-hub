import {
  BrowserWindow
} from "electron";

import config from "./config";

/**
 * 在 Windows 兼容保存模式下暂时收起可见的截图窗口，避免遮挡保存对话框。
 * @param owner 发起另存为操作的浮层或贴图窗口。
 * @returns 恢复原窗口和焦点的回调，无需收起时返回 undefined。
 */
export default function hideForSave(owner: BrowserWindow): (() => void) | undefined {
  if (process.platform !== "win32" || !config.get().listary) {
    return;
  }

  const isView = (win: BrowserWindow, view: string): boolean => {
    const url = win.webContents.getURL();

    return (/^https?:|^file:/).test(url) && new URL(url).searchParams.has(view);
  };

  if (!isView(owner, "overlay") && !isView(owner, "pin")) {
    return;
  }

  const focus = BrowserWindow.getFocusedWindow();

  const windows = BrowserWindow.getAllWindows().filter(win => {
    return win.isVisible() && (win === owner || isView(win, "overlay"));
  });

  for (const win of windows) {
    win.hide();
  }

  return () => {
    for (const win of windows) {
      if (!win.isDestroyed()) {
        win.showInactive();
      }
    }

    if (focus && !focus.isDestroyed()) {
      focus.focus();
    }
  };
}
