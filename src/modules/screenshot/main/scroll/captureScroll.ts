import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  Rectangle,
  IpcMainEvent
} from "electron";

import {
  setTimeout as delay
} from "node:timers/promises";

import waitForControls from "./waitForControls";
import controlBounds from "./controlBounds";
import combineSignals from "../combineSignals";
import {
  readScreens
} from "../screens";
import type {
  IScreenImage
} from "../screens";
import createStrip from "./createStrip";

/** 首帧来自干净的截图浮层原图。控制条优先避开选区，仅拼接后续帧下方的新内容。 */
export default async function captureScroll(initial: IScreenImage, box: Rectangle, open: (bounds: Rectangle) => BrowserWindow, cancel: AbortSignal): Promise<Uint8Array | undefined> {
  const {
    display, bytes
  } = initial;

  const {
    position, skip
  } = controlBounds(display, box);

  const strip = await createStrip(bytes, box, skip);

  cancel.throwIfAborted();
  const controls = open(position);

  const stop = new AbortController();

  const deadline = AbortSignal.timeout(180_000);

  const signal = combineSignals([
    cancel,
    stop.signal,
    deadline
  ]);

  let save = false;

  let failed = false;

  function finish(event: IpcMainEvent, keep: boolean): void {
    if (controls.isDestroyed() || event.sender !== controls.webContents) {
      return;
    }

    save = keep;

    if (keep) {
      controls.webContents.send("scroll:progress", "正在检查最后一屏…");
    } else {
      stop.abort();
    }
  }

  ipcMain.on("scroll:stop", finish);
  controls.once("closed", () => {
    stop.abort();
  });
  controls.webContents.once("render-process-gone", () => {
    failed = true;
    stop.abort();
  });

  controls.webContents.once("did-fail-load", () => {
    failed = true;
    stop.abort();
  });

  try {
    await waitForControls(controls, signal);

    while (!signal.aborted) {

      // 缩短两帧之间的等待，减少回滚后再次下滚时越过接缝的情况。
      // eslint-disable-next-line no-await-in-loop -- 每帧处理完再等下一次滚动，避免采集请求堆积。
      await delay(200, undefined, {
        signal
      });

      // 完成时再读取一帧，包含最后一次滚动，取消则立即中止。
      const finalFrame = save;

      // eslint-disable-next-line no-await-in-loop -- 按选中屏幕顺序取帧。
      const frames = await readScreens(signal, display.id);

      // eslint-disable-next-line no-await-in-loop -- 接缝计算依赖上一次成功拼接的画面。
      const message = await strip.add(frames[0].bytes);

      if (finalFrame) {
        stop.abort();
      } else if (!controls.isDestroyed() && !save) {
        controls.webContents.send("scroll:progress", message);
      }
    }
  } catch (error) {
    if (!signal.aborted) {
      throw error;
    }
  } finally {
    ipcMain.off("scroll:stop", finish);

    if (!controls.isDestroyed()) {
      controls.destroy();
    }
  }

  if (cancel.aborted) {
    return;
  }

  if (failed) {
    throw new Error("滚动截图控制条加载失败，请重新打开。");
  }

  // 到时自动结束并保留已拼好的内容。关闭控制条也会触发 stop，按首次中止原因区分取消和超时。
  const expired = deadline.aborted && signal.reason === deadline.reason;

  return save || expired ? strip.finish() : undefined;
}
