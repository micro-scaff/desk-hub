import {
  screen
} from "electron";

import type IScreenImage from "@/platform/screens/IScreenImage";
import imageSize from "@/platform/screens/imageSize";
import type {
  IPoint,
  IRect
} from "@/shared/utils/geometry";

interface IHints {
  cursor?: IPoint;
  windows?: IRect[];
}

/**
 * 仅在指针所在屏幕初始化高亮，避免相邻屏幕也高亮窗口。
 * @param image 浮层本次展示的原图。
 * @returns 以当前图片左上角为原点的窗口列表和指针坐标。
 */
export default function windowHints(image: IScreenImage): IHints {
  const {
    windows
  } = image;

  if (!windows?.length) {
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
