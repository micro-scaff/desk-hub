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

import combineSignals from "@/platform/screens/combineSignals";
import {
  readScreens
} from "@/platform/screens";
import type {
  IScreenImage
} from "@/platform/screens";

import controlBounds from "./controlBounds";
import waitForControls from "./waitForControls";
import createStrip from "./createStrip";
import unaligned from "./unaligned";

const frameInterval = 100;

/**
 * 从框选时的首帧开始连续采样，在已有长图下方追加对齐的新内容。
 * @param initial 包含目标显示器信息的首帧原图。
 * @param box 要拼接的原图像素选区。
 * @param open 按桌面逻辑边界创建控制条的窗口工厂。
 * @param cancel 整轮截图的外部取消信号。
 * @returns 完成或超时时返回已拼接的 PNG，取消时返回 undefined。
 */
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

  let checking = false;

  let confirmPartial = false;

  let save = false;

  let failed = false;

  function finish(event: IpcMainEvent, keep: boolean): void {
    if (signal.aborted || controls.isDestroyed() || event.sender !== controls.webContents) {
      return;
    }

    if (!keep) {
      stop.abort();
    } else if (!checking) {
      checking = true;
      controls.webContents.send("scroll:progress", "正在检查最后一屏…");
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

    let nextAt = 0;

    while (!signal.aborted) {

      // 首次立即采集。后续只补足帧间隔，慢帧不额外等待，也不并发补帧。
      const wait = Math.ceil(nextAt - performance.now());

      if (wait > 0) {
        // eslint-disable-next-line no-await-in-loop -- 取屏和拼接串行进行，避免积压帧。
        await delay(wait, undefined, {
          signal
        });
      }

      signal.throwIfAborted();

      // 用户在取屏过程中点完成时，本次取屏可能早于最后一次滚动，需要再取一帧。
      const finalFrame = checking;

      nextAt = performance.now() + frameInterval;
      // eslint-disable-next-line no-await-in-loop -- 按选中屏幕顺序取帧。
      const frames = await readScreens(signal, display.id, strip.preferBitmap);

      signal.throwIfAborted();
      // eslint-disable-next-line no-await-in-loop -- 接缝计算依赖上一次成功拼接的画面。
      const message = await strip.add(frames[0].bytes, signal);

      signal.throwIfAborted();

      if (finalFrame) {
        if (message !== unaligned || confirmPartial) {
          save = true;

          break;
        }

        checking = false;
        confirmPartial = true;
      }

      if (!checking && !controls.isDestroyed()) {

        // 重复未对齐的帧保留确认提示，滚回可拼接区域后自动恢复正常进度。
        if (message !== unaligned) {
          confirmPartial = false;
        }

        controls.webContents.send("scroll:progress", confirmPartial ? "末屏未对齐，再点完成只保留已截部分" : message);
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
