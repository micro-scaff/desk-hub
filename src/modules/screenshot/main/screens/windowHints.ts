/**
 * 为截图首帧及后续补齐的窗口信息计算初始光标坐标。
 */
import {
  screen
} from "electron";

import type IScreenImage from "@/platform/screens/IScreenImage";
import imageSize from "@/platform/screens/imageSize";
import type IWindowHints from "@/shared/contracts/capture/IWindowHints";

/**
 * 仅在指针所在屏幕初始化光标，窗口提示尚未返回时也允许立即按键微调。
 * @param image 浮层本次展示的原图。
 * @param pending 是否仍在等待本帧的自动选窗结果。
 * @returns 以当前图片左上角为原点的窗口列表和指针坐标。
 */
export default function windowHints(image: IScreenImage, pending = false): IWindowHints {
  const {
    windows
  } = image;

  if (!pending && !windows?.length) {
    return {};
  }

  const {
    bounds
  } = image.display;

  const point = screen.getCursorScreenPoint();

  const x = point.x - bounds.x;

  const y = point.y - bounds.y;

  if (x < 0 || y < 0 || x >= bounds.width || y >= bounds.height) {
    return {
      windows
    };
  }

  const size = imageSize(image);

  return {
    windows,
    cursor: {
      x: Math.round(x * size.width / bounds.width),
      y: Math.round(y * size.height / bounds.height)
    }
  };
}
