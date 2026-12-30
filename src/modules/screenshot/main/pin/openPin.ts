import {
  screen
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import type IPinCard from "../../types/IPinCard";
import type IPin from "./IPin";
import type IPinSet from "./IPinSet";
import pinLayout from "./pinLayout";
import {
  initialLayout
} from "./geometry";
import setPinned from "./setPinned";
import waitForPin from "./waitForPin";
import pinMenu from "./pinMenu";
import updatePins from "./updatePins";

interface IOpen {
  data: Uint8Array | IPinCard;
  box?: Rectangle;
  displayId?: number;
  valid?: () => boolean;
  restore?: (pin: IPin) => void;
}

/**
 * 创建贴图打开流程，等内容解码和窗口就绪后再显示贴图。
 * @param set 登记新窗口及其状态的贴图集合。
 * @param create 按初始逻辑边界创建贴图窗口的工厂。
 * @returns 按内容与布局打开贴图的异步函数，来源失效时不创建贴图。
 */
export default function openPin(set: IPinSet, create: (bounds: Rectangle) => BrowserWindow) {
  return async function open({
    data, box, displayId, valid, restore
  }: IOpen): Promise<IPin | undefined> {
    const main = set.main();

    const png = data instanceof Uint8Array ? data : undefined;

    const card = data instanceof Uint8Array ? undefined : data;

    let size = {
      width: 320,
      height: card?.kind === "color" ? 220 : 188
    };

    if (png) {
      if (box) {
        size = {
          width: box.width,
          height: box.height
        };
      } else {
        const {
          default: sharp
        } = await import("sharp");

        const {
          width, height
        } = await sharp(png, {
          limitInputPixels: 40_000_000
        }).metadata();

        size = {
          width,
          height
        };
      }
    }

    const {
      bounds, scale
    } = png
      ? await pinLayout(
          png,
          box ?? {
            x: 0,
            y: 0,
            ...size
          },
          main,
          displayId
      )
      : initialLayout(size, screen.getDisplayMatching(main.getBounds()).workArea);

    if (valid && !valid()) {
      return;
    }

    const win = create(bounds);

    const key = win.webContents.id;

    const base = png
      ? {
        bytes: png,
        size,
        gray: false,
        invert: false
      }
      : undefined;

    const item: IPin = {
      win,
      size,
      scale,
      originalScale: scale,
      opacity: 1,
      pinned: true,
      png,
      original: base,
      base,
      history: [],
      group: "",
      selected: set.solo,
      hidden: false,
      stretch: false,
      spaces: true,
      revision: 0,
      card,
      loading: true
    };

    set.pins.set(key, item);
    win.once("closed", () => {
      set.pins.delete(key);
      updatePins(set);
    });

    try {
      restore?.(item);
      setPinned(win, item.pinned, item.spaces);
      await waitForPin(win);

      if (valid && !valid()) {
        win.destroy();

        return;
      }

      win.webContents.on("context-menu", () => {
        if (!item.workspace) {
          pinMenu(item, set);
        }
      });
      win.webContents.once("render-process-gone", () => {
        if (!win.isDestroyed()) {
          win.destroy();
        }
      });
      item.loading = false;

      if (!item.hidden) {
        win.show();
      }

      updatePins(set);

      return item;
    } catch (error) {
      if (!win.isDestroyed()) {
        win.destroy();
      }

      throw error;
    }
  };
}
