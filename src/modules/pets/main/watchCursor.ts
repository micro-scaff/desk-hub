import {
  screen
} from "electron";
import type {
  BrowserWindow
} from "electron";

import watchDestination from "./watchDestination";

interface ICursor {
  interacting: () => boolean;
  setPassive: (value: boolean) => void;
}

/**
 * 空白处穿透，宠物本体和按钮可交互。指针静止时仍需定期检查经过的宠物。
 * @param win 宠物浮层。
 * @param initiallyPassive 截图期间新建的窗口是否只显示画面。
 * @returns 查询当前交互状态和切换鼠标穿透的方法。
 */
export default function watchCursor(win: BrowserWindow, initiallyPassive: boolean): ICursor {
  const syncDestination = watchDestination(win);

  let passive = initiallyPassive;

  let hit = false;

  function syncMouse(): void {
    win.setIgnoreMouseEvents(passive || !hit, {
      forward: true
    });
  }

  win.webContents.ipc.on("pets:hit", (_event, next: boolean) => {
    if (hit === next || typeof next !== "boolean" || (next && !win.isVisible())) {
      return;
    }

    hit = next;
    syncMouse();
  });

  win.on("hide", () => {
    hit = false;
    syncMouse();
  });

  const timer = setInterval(() => {
    if (passive || !win.isVisible()) {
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

  return {
    interacting: () => {
      return !passive && hit && !win.isDestroyed() && win.isVisible();
    },
    setPassive(value) {
      passive = value;
      syncMouse();

      if (passive) {
        syncDestination(false);
      }
    }
  };
}
