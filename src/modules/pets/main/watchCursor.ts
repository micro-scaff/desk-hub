import {
  screen
} from "electron";
import type {
  BrowserWindow
} from "electron";

/**
 * 浮层始终穿透，定期传入工作区内的指针位置，静止指针也能让经过的宠物停下。
 * @param win 宠物浮层。
 * @returns {void} 无返回值，窗口关闭时自动释放。
 */
export default function watchCursor(win: BrowserWindow): void {
  const timer = setInterval(() => {
    if (!win.isVisible()) {
      return;
    }

    const point = screen.getCursorScreenPoint();

    const bounds = win.getBounds();

    win.webContents.send("pets:cursor", point.x - bounds.x, point.y - bounds.y);
  }, 80);

  win.once("closed", () => {
    clearInterval(timer);
  });
}
