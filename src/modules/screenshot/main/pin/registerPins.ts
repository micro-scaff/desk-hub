import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import type {
  TPinCommand
} from "../../types";
import type IPin from "./IPin";
import setPinned from "./setPinned";
import pinMenu from "./pinMenu";
import pinLayout from "./pinLayout";
import adjustPin from "./adjustPin";
import waitForPin from "./waitForPin";

interface IPinHost {
  create: (bounds: Rectangle) => BrowserWindow;
  getMainWindow: () => BrowserWindow;
  frame: (id: number) => {
    displayId: number;
    ready: boolean;
  } | undefined;
  finish: () => void;
}

/** 主窗口、滚动截图编辑器和本次截图浮层都能创建贴图，贴图只能操作自身。 */
export default function registerPins(host: IPinHost): void {
  const pins = new Map<number, IPin>();

  const pending = new Set<number>();

  ipcMain.handle("pin:create", async ({
    sender
  }, png: Uint8Array, box: Rectangle) => {
    const {
      id
    } = sender;

    const frame = host.frame(id);

    const main = host.getMainWindow();

    if ((sender !== main.webContents && !frame?.ready) || pending.has(id)) {
      throw new Error("请在有效的截图窗口中操作。");
    }

    pending.add(id);

    try {
      const {
        bounds, scale
      } = await pinLayout(png, box, main, frame?.displayId);

      if (sender.isDestroyed() || (frame && host.frame(id) !== frame)) {
        return;
      }

      const win = host.create(bounds);

      const key = win.webContents.id;

      const item: IPin = {
        win,
        size: {
          width: box.width,
          height: box.height
        },
        scale,
        originalScale: scale,
        opacity: 1,
        pinned: true,
        png
      };

      pins.set(key, item);
      win.once("closed", () => {
        pins.delete(key);
      });

      try {
        setPinned(win, true);
        await waitForPin(win);

        if (sender.isDestroyed() || (frame && host.frame(id) !== frame)) {
          win.destroy();

          return;
        }

        win.webContents.on("context-menu", () => {
          pinMenu(item);
        });
        win.webContents.once("render-process-gone", () => {
          if (!win.isDestroyed()) {
            win.destroy();
          }
        });
        win.show();

        if (frame) {
          host.finish();
        }
      } catch (error) {
        if (!win.isDestroyed()) {
          win.destroy();
        }

        throw error;
      }
    } finally {
      pending.delete(id);
    }
  });

  ipcMain.handle("pin:image", ({
    sender
  }) => {
    const pin = pins.get(sender.id);

    if (!pin?.png) {
      throw new Error("贴图已失效。");
    }

    // 仅允许同一窗口重复读取，页面刷新时不需要重新截图。
    return pin.png;
  });

  ipcMain.on("pin:menu", ({
    sender
  }) => {
    const pin = pins.get(sender.id);

    if (pin) {
      pinMenu(pin);
    }
  });

  ipcMain.handle("pin:adjust", ({
    sender
  }, action: TPinCommand, delta: number) => {
    const pin = pins.get(sender.id);

    if (!pin) {
      throw new Error("贴图已经关闭。");
    }

    return adjustPin(pin, action, delta);
  });
  ipcMain.on("pin:move", ({
    sender
  }, x: number, y: number) => {
    const pin = pins.get(sender.id);

    if (pin && Number.isSafeInteger(x) && Number.isSafeInteger(y) && Math.abs(x) < 1_000_000 && Math.abs(y) < 1_000_000) {
      pin.win.setPosition(x, y);
    }
  });
  ipcMain.on("pin:close", ({
    sender
  }) => {
    pins.get(sender.id)?.win.close();
  });
}
