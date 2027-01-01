/**
 * 检查截图 IPC 的发送窗口，协调首帧、选窗、刷新与交付。
 */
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
import config from "./output/config";
import windowHints from "./screens/windowHints";
import withWindows from "./screens/withWindows";
import refreshOverlay from "./screens/refreshOverlay";
import type {
  createOverlays
} from "./overlays";

interface IActions {
  host: Pick<ICaptureHost, "getMainWindow" | "getPetWindow" | "canExtract" | "onExtractText">;
  overlays: ReturnType<typeof createOverlays>;
  waitForActivation: (id: number) => Promise<void> | undefined;
  capture: (options?: ICaptureOptions) => Promise<Uint8Array | undefined>;
  plan: ReturnType<typeof capturePlan>;
  signal: () => AbortSignal | undefined;
  session: {
    scroll: boolean;
    hideMainWindow: boolean;
  };
}

/**
 * 注册普通截图与滚动选区操作，只响应本轮对应窗口的请求。
 * @param actions 当前截图会话和可用的主进程操作。
 * @returns {void} 无返回值。
 */
export default function registerActions(actions: IActions): void {
  const {
    host, overlays, waitForActivation, capture, session, plan, signal
  } = actions;

  // 刷新沿用本轮截图启动时的主窗口隐藏设置。
  const refresh = refreshOverlay(overlays, () => {
    return session.hideMainWindow ? host.getMainWindow() : undefined;
  }, host.getPetWindow);

  registerOutput(host.getMainWindow, id => {
    return !session.scroll && overlays.frame(id)?.ready === true;
  });

  ipcMain.handle("capture:start", (event, options?: ICaptureOptions) => {
    if (event.sender !== host.getMainWindow().webContents) {
      throw new Error("截图窗口无效");
    }

    return capture(options);
  });
  ipcMain.on("capture:abort-delay", event => {
    if (event.sender === host.getMainWindow().webContents) {
      plan.cancelDelay();
    }
  });

  // 各屏独立框选。从空白屏退出时，让最近选中的那一屏合成带标注的结果。
  let selected: number | undefined;

  ipcMain.on("capture:selected", ({
    sender
  }) => {
    if (!session.scroll && overlays.frame(sender.id)?.image) {
      selected = sender.id;
    }
  });
  ipcMain.on("capture:close-empty", ({
    sender
  }) => {
    if (session.scroll || !overlays.frame(sender.id)?.ready) {
      return;
    }

    const owner = selected !== undefined && sender.id !== selected ? overlays.frame(selected) : undefined;

    if (owner?.ready && !owner.window.isDestroyed()) {
      owner.window.focus();
      owner.window.webContents.send("capture:backup");
    } else {
      overlays.finish();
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

    return refresh(event.sender.id, signal(), config.get().detectWindows && plan.displayId === undefined);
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

    const hintsPending = Boolean(withWindows.pending(frame.image));

    frame.timing?.("sent");

    return {
      ...windowHints(frame.image, hintsPending),
      timing: Boolean(frame.timing),
      ...hintsPending && {
        hintsPending: true
      },
      bytes: frame.image.bytes,
      mime: frame.image.mime,
      initial: plan.initial(frame.displayId),
      scrolling: session.scroll,
      canExtract: host.canExtract()
    };
  });
  ipcMain.on("capture:decoded", event => {
    overlays.frame(event.sender.id)?.timing?.("decoded");
  });
  ipcMain.handle("capture:window-hints", async event => {
    const {
      id
    } = event.sender;

    const frame = overlays.frame(id);

    const image = frame?.image;

    if (!image || session.scroll) {
      return {};
    }

    await withWindows.pending(image);

    // 仅返回本屏本帧的窗口边界，取消、刷新或退出后不再交付。
    return overlays.frame(id)?.image === image && !signal()?.aborted ? windowHints(image) : {};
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
