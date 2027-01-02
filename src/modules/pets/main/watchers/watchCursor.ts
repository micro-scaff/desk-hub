/** 同步桌面指针和截图时的被动状态。 */
import {
  screen
} from "electron";
import type {
  BrowserWindow
} from "electron";

import kinds from "../../species/kinds";
import careStatus from "../../reminders/main/careStatus";
import readIdle from "./readIdle";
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

  let checkAt = 0;

  let resting = false;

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

  win.webContents.ipc.on("pets:ready", () => {
    if (passive) {
      win.webContents.send("pets:passive", true);
    }
  });
  const timer = setInterval(() => {
    if (passive || !win.isVisible()) {
      return;
    }

    if (Date.now() >= checkAt) {
      checkAt = Date.now() + 2000;
      const enabled = kinds.some(kind => {
        return careStatus.roaming(kind) && careStatus.home?.[kind]?.interaction;
      });

      const idle = enabled ? readIdle() : 0;

      const away = idle !== undefined && idle >= 300_000;

      if (idle !== undefined && away !== resting) {
        resting = !resting;
        win.webContents.send("pets:idle", resting);
      }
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
      if (passive !== value) {
        win.webContents.send("pets:passive", value);
      }

      passive = value;
      syncMouse();

      if (passive) {
        syncDestination(false);
      }
    }
  };
}
