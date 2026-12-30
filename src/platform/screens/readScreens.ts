import {
  desktopCapturer,
  screen
} from "electron";

import {
  setTimeout as delay
} from "node:timers/promises";

import combineSignals from "./combineSignals";
import type IScreenImage from "./IScreenImage";
import overlayBitmap from "./overlayBitmap";

/**
 * 按物理像素尺寸读取各屏幕原图，并用显示器编号匹配采集结果。
 * @param signal 当前采集任务的取消信号。
 * @param displayId 指定屏幕的编号，省略时读取全部屏幕。
 * @param preview 是否优先使用快速预览位图。
 * @returns 按显示器匹配的图像和屏幕信息。
 */
async function collectScreens(signal: AbortSignal, displayId?: number, preview = false): Promise<IScreenImage[]> {
  const all = screen.getAllDisplays();

  const displays = all.filter(display => {
    return displayId === undefined || display.id === displayId;
  });

  if (displays.length === 0) {
    throw new Error("未检测到可用显示器，请检查屏幕连接。");
  }

  // 不同分辨率共用同一采集尺寸会引入缩放，只让物理像素尺寸相同的屏幕复用请求。
  const groups = new Map<string, Promise<Electron.DesktopCapturerSource[]>>();

  return Promise.all(displays.map(async (display): Promise<IScreenImage> => {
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

    // 系统采集无法中断，编码前再次检查任务是否已取消，丢弃迟到的画面。
    signal.throwIfAborted();

    // 只有实际单屏且采集源缺少编号时才按位置匹配，避免刷新或续帧时误取其他屏幕。
    const source =
        all.length === 1 && sources.length === 1 && !sources[0].display_id
          ? sources[0]
          : sources.find(s => {
            return s.display_id === String(display.id);
          });

    if (!source || source.thumbnail.isEmpty()) {
      throw new Error("无法获取显示器画面，请检查屏幕连接和截图权限。");
    }

    // 浮层和无色彩配置的滚动续帧可直接用位图。首帧、带色彩配置或尺寸异常时使用 PNG。
    const bitmap = preview ? overlayBitmap(source.thumbnail, display) : undefined;

    return {
      display,
      bytes: bitmap ?? source.thumbnail.toPNG({
        scaleFactor: display.scaleFactor
      }),
      mime: bitmap ? "image/bmp" : "image/png"
    };
  }));
}

/**
 * 屏幕采集最多等待 15 秒，退出应用或显示器变化时提前结束。
 * @param cancel 外部请求取消本次采集的信号。
 * @param displayId 目标显示器编号，省略时读取全部显示器。
 * @param preview 是否优先使用适合快速预览的位图。
 * @returns 与目标显示器逐一对应的屏幕图像。
 */
export default async function readScreens(cancel: AbortSignal, displayId?: number, preview = false): Promise<IScreenImage[]> {
  cancel.throwIfAborted();
  const controller = new AbortController();

  const signal = combineSignals([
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
      collectScreens(signal, displayId, preview),
      timeout
    ]);
  } finally {

    // 成功后取消计时器，超时后阻止尚未返回的画面继续编码。
    controller.abort();
  }
}
