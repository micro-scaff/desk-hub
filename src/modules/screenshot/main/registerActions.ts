import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import {
  validateImage
} from "@/platform/images";

import type {
  createOverlays
} from "./overlays";

interface IActions {
  host: {
    getMainWindow: () => BrowserWindow;
    canExtract: () => boolean;
    onExtractText: (png: Uint8Array) => void;
  };
  overlays: ReturnType<typeof createOverlays>;
  capture: (scroll?: boolean) => Promise<Uint8Array | undefined>;
  isScroll: () => boolean;
  select: (box: Rectangle, displayId: number) => void;
}

/** 普通截图与滚动选区都只响应对应窗口的请求。 */
export default function registerActions({
  host, overlays, capture, isScroll, select
}: IActions): void {
  ipcMain.handle("capture:start", event => {
    if (event.sender !== host.getMainWindow().webContents) {
      throw new Error("截图窗口无效");
    }

    return capture();
  });
  ipcMain.handle("capture:scroll", event => {
    if (event.sender !== host.getMainWindow().webContents) {
      throw new Error("截图窗口无效");
    }

    return capture(true);
  });
  ipcMain.on("capture:region", (event, box: Rectangle) => {
    const frame = overlays.frame(event.sender.id);

    if (!frame?.ready || !isScroll() || !box) {
      return;
    }

    if (
      [
        box.x,
        box.y,
        box.width,
        box.height
      ].some(value => {
        return !Number.isSafeInteger(value);
      }) ||
      box.x < 0 ||
      box.y < 0 ||
      box.width < 80 ||
      box.height < 120
    ) {
      return;
    }

    select(box, frame.displayId);
    overlays.finish();
  });
  ipcMain.handle("capture:frame", async event => {
    const {
      id
    } = event.sender;

    const frame = overlays.frame(id);

    await frame?.loaded;

    // 等待时浮层可能已经关闭，拒绝为失效的窗口分发截图。
    if (!frame?.png || overlays.frame(id) !== frame) {
      throw new Error("截图已失效，请重试。");
    }

    return {
      png: frame.png,
      scrolling: isScroll(),
      canExtract: host.canExtract()
    };
  });
  ipcMain.on("capture:finish", (event, png?: Uint8Array, extract?: boolean) => {
    if (!overlays.frame(event.sender.id)) {
      return;
    }

    if (png !== undefined) {
      try {
        validateImage(png);
      } catch (error) {
        overlays.finish(undefined, error instanceof Error ? error : new Error("截图数据无效。"));

        return;
      }
    }

    overlays.finish(png);

    if (png && extract && host.canExtract()) {
      host.onExtractText(png);
    }
  });
}
