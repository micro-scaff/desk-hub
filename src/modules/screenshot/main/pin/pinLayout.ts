import {
  screen
} from "electron";
import type {
  Rectangle,
  BrowserWindow
} from "electron";

import {
  validateImage
} from "@/platform/images";

import {
  initialLayout
} from "./geometry";
import type {
  IPinLayout
} from "./geometry";

/**
 * 核对 PNG 的实际尺寸，将原图选区转换为目标显示器上的初始窗口布局。
 * @param png 待显示的 PNG 数据。
 * @param box 原图像素坐标中的选区。
 * @param main 未指定屏幕时用于定位的主窗口。
 * @param displayId 框选来源显示器的编号。
 * @returns 贴图窗口的逻辑边界与缩放比例。
 */
export default async function pinLayout(png: Uint8Array, box: Rectangle, main: BrowserWindow, displayId?: number): Promise<IPinLayout> {
  validateImage(png);

  // 在使用贴图时加载原生模块，旧系统缺少运行库时仍能启动主窗口。
  const {
    default: sharp
  } = await import("sharp");

  const meta = await sharp(png, {
    limitInputPixels: 40_000_000
  }).metadata();

  if (meta.format !== "png" || Math.max(meta.width, meta.height) > 16_384 || box?.width !== meta.width || box.height !== meta.height) {
    throw new Error("无法读取贴图，请重新选择图片。");
  }

  if (displayId === undefined) {
    return initialLayout(box, screen.getDisplayMatching(main.getBounds()).workArea);
  }

  const display = screen.getAllDisplays().find(item => {
    return item.id === displayId;
  });

  if (!display || !Number.isSafeInteger(box.x) || !Number.isSafeInteger(box.y)) {
    throw new Error("显示器已更改，请重新截图。");
  }

  const {
    bounds, workArea, scaleFactor
  } = display;

  return initialLayout(box, workArea, {
    x: bounds.x + box.x / scaleFactor,
    y: bounds.y + box.y / scaleFactor,
    width: box.width / scaleFactor,
    height: box.height / scaleFactor
  });
}
