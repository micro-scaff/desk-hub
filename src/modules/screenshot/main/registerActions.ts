import {
  ipcMain
} from "electron";
import type {
  Rectangle
} from "electron";

import {
  validateImage
} from "@/platform/images";

import type ICaptureHost from "./ICaptureHost";
import type ICaptureOptions from "../types/ICaptureOptions";
import type capturePlan from "./screens/capturePlan";
import registerOutput from "./output/registerOutput";
import refreshOverlay from "./screens/refreshOverlay";
import type {
  createOverlays
} from "./overlays";

interface IActions {
  host: Pick<ICaptureHost, "getMainWindow" | "canExtract" | "onExtractText">;
  overlays: ReturnType<typeof createOverlays>;
  waitForActivation: (id: number) => Promise<void> | undefined;
  capture: (scroll?: boolean, tray?: boolean, options?: ICaptureOptions) => Promise<Uint8Array | undefined>;
  plan: ReturnType<typeof capturePlan>;
  signal: () => AbortSignal | undefined;
  session: {
    scroll: boolean;
    hideMainWindow: boolean;
  };
  select: (box: Rectangle, displayId: number) => void;
}

/** 普通截图与滚动选区都只响应对应窗口的请求。 */
export default function registerActions({
  host, overlays, waitForActivation, capture, session, select, plan, signal
}: IActions): void {

  // 刷新沿用本轮截图启动时的主窗口隐藏设置。
  const refresh = refreshOverlay(overlays, () => {
    return session.hideMainWindow ? host.getMainWindow() : undefined;
  });

  registerOutput(host.getMainWindow, id => {
    return overlays.frame(id)?.ready === true;
  });

  ipcMain.handle("capture:start", (event, options?: ICaptureOptions) => {
    if (event.sender !== host.getMainWindow().webContents) {
      throw new Error("截图窗口无效");
    }

    return capture(false, false, options);
  });
  ipcMain.on("capture:abort-delay", event => {
    if (event.sender === host.getMainWindow().webContents) {
      plan.cancelDelay();
    }
  });
  ipcMain.on("capture:remember", (event, box: Rectangle) => {
    const frame = overlays.frame(event.sender.id);

    if (frame?.ready && frame.image && !session.scroll) {
      plan.remember(frame.image, box);
    }
  });
  ipcMain.handle("capture:refresh", event => {
    if (session.scroll) {
      throw new Error("滚动截图期间无法刷新。");
    }

    return refresh(event.sender.id, signal());
  });
  ipcMain.handle("capture:scroll", event => {
    if (event.sender !== host.getMainWindow().webContents) {
      throw new Error("截图窗口无效");
    }

    return capture(true);
  });
  ipcMain.on("capture:region", (event, box: Rectangle) => {
    const frame = overlays.frame(event.sender.id);

    if (!frame?.ready || !session.scroll || !box) {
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

    // 待命窗口可先完成界面加载，只有用户触发截图后才关联本次画面。
    await waitForActivation(id);
    const frame = overlays.frame(id);

    await frame?.loaded;

    // 退出或切换显示器也会唤醒待命请求。窗口已关闭时正常结束，不发送过期画面。
    if (!frame?.image || overlays.frame(id) !== frame) {
      return;
    }

    return {
      bytes: frame.image.bytes,
      mime: frame.image.mime,
      initial: plan.initial(frame.displayId),
      scrolling: session.scroll,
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
