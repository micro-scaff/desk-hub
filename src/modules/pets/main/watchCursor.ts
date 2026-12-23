import {
  screen
} from "electron";
import type {
  BrowserWindow
} from "electron";

import watchDestination from "./watchDestination";

/**
 * 空白处穿透，宠物本体和按钮可交互。指针静止时仍需定期检查经过的宠物。
 * @param win 宠物浮层。
 * @returns 判断当前浮层是否正在接收鼠标交互。
 */
export default function watchCursor(win: BrowserWindow): () => boolean {
  const syncDestination = watchDestination(win);

  let interactive = false;

  win.webContents.ipc.on("pets:hit", (_event, hit: boolean) => {
    if (interactive === hit || typeof hit !== "boolean" || (hit && !win.isVisible())) {
      return;
    }

    interactive = hit;
    win.setIgnoreMouseEvents(!hit, {
      forward: true
    });
  });

  win.on("hide", () => {
    interactive = false;
    win.setIgnoreMouseEvents(true, {
      forward: true
    });
  });

  const timer = setInterval(() => {
    if (!win.isVisible()) {
      return;
    }

    syncDestination();
    const point = screen.getCursorScreenPoint();

    const bounds = win.getBounds();

    win.webContents.send("pets:cursor", point.x - bounds.x, point.y - bounds.y);
  }, 80);

  win.once("closed", () => {
    clearInterval(timer);
  });

  return () => {
    return interactive && !win.isDestroyed() && win.isVisible();
  };
}
