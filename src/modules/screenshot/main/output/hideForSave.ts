import {
  BrowserWindow
} from "electron";

import config from "./config";

/** 对话框脱离原窗口后再隐藏浮层，取消也恢复原先可见的窗口。 */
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
