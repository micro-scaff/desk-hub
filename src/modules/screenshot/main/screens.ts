import {
  desktopCapturer,
  dialog,
  screen,
  shell,
  systemPreferences
} from "electron";
import type {
  Display
} from "electron";

import {
  setTimeout as delay
} from "node:timers/promises";

interface IScreenImage {
  display: Display;
  png: Uint8Array;
}

async function collectScreens(signal: AbortSignal): Promise<IScreenImage[]> {
  const displays = screen.getAllDisplays();

  if (displays.length === 0) {
    throw new Error("未检测到可用显示器，请检查屏幕连接。");
  }

  // Electron also upscales smaller displays to the requested size. Group only
  // displays of equal pixel dimensions so 1:1 crops keep their original detail.
  const groups = new Map<string, Promise<Electron.DesktopCapturerSource[]>>();

  return Promise.all(displays.map(async display => {
    const width = Math.round(display.size.width * display.scaleFactor);

    const height = Math.round(display.size.height * display.scaleFactor);

    const key = `${width}x${height}`;

    let frames = groups.get(key);

    if (!frames) {
      frames = desktopCapturer.getSources({
        types: [
          "screen"
        ],
        thumbnailSize: {
          width,
          height
        }
      });
      groups.set(key, frames);
    }

    const sources = await frames;

    // getSources cannot be cancelled. Discard late results before encoding.
    signal.throwIfAborted();

    const source = displays.length === 1 && sources.length === 1
      ? sources[0] : sources.find(s => {
        return s.display_id === String(display.id);
      });

    if (!source || source.thumbnail.isEmpty()) {
      throw new Error("无法获取显示器画面，请检查屏幕连接和截图权限。");
    }

    const png = source.thumbnail.toPNG({
      scaleFactor: display.scaleFactor
    });

    return {
      display,
      png
    };
  }));
}

export async function requestPermission(): Promise<void> {
  const result = await dialog.showMessageBox({
    type: "info",
    title: "屏幕截图",
    message: "请允许 DeskHub 访问屏幕",
    detail: "前往「隐私与安全性」中的屏幕录制设置，允许当前应用录制屏幕，然后重新打开应用。",
    buttons: [
      "打开系统设置",
      "取消"
    ],
    cancelId: 1
  });

  if (result.response === 0) {
    await shell.openExternal("x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture");
  }
}

export function needsPermission(): boolean {
  return process.platform === "darwin" && systemPreferences.getMediaAccessStatus("screen") !== "granted";
}

export function watchDisplays(cancel: () => void): () => void {
  function onMetricsChanged(_event: Electron.Event, _display: Display, changes: string[]): void {

    // Showing a macOS overlay can hide the dock and alter only the work area.
    if (changes.some(key => {
      return [
        "bounds",
        "scaleFactor",
        "rotation"
      ].includes(key);
    })) {
      cancel();
    }
  }

  screen.on("display-added", cancel);
  screen.on("display-removed", cancel);
  screen.on("display-metrics-changed", onMetricsChanged);

  return () => {
    screen.off("display-added", cancel);
    screen.off("display-removed", cancel);
    screen.off("display-metrics-changed", onMetricsChanged);
  };
}

export async function readScreens(cancel: AbortSignal): Promise<IScreenImage[]> {
  cancel.throwIfAborted();
  const controller = new AbortController();

  const signal = AbortSignal.any([
    cancel,
    controller.signal
  ]);

  const timeout = delay(15_000, undefined, {
    signal
  }).then(() => {
    throw new Error("读取屏幕超时，请重试。");
  });

  try {
    return await Promise.race([
      collectScreens(signal),
      timeout
    ]);
  } finally {
    controller.abort();
  }
}

export type { IScreenImage };
