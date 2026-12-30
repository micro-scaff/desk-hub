import type {
  Size
} from "electron";

import {
  clamp
} from "@/shared/utils/geometry";
import type {
  IRect
} from "@/shared/utils/geometry";

/**
 * 将系统窗口与当前屏幕相交，按实际位图尺寸转换两侧边界，保留从前往后的命中顺序。
 * @param data 每个窗口五个小端双精度数，依次为编号和左、上、右、下边界。
 * @param excluded 取屏时排除的窗口编号。
 * @param bounds 当前屏幕在系统坐标系中的范围，可包含负坐标。
 * @param size 原图像素尺寸。
 * @returns 裁剪到当前屏幕、去重后的像素选区。
 */
export default function windowRects(data: Buffer, excluded: Set<number>, bounds: IRect, size: Size): IRect[] {
  const result: IRect[] = [];

  if (data.length % 40 || data.length > 512 * 40 || !(bounds.width > 0 && bounds.height > 0 && size.width > 0 && size.height > 0)) {
    return result;
  }

  const seen = new Set<string>();

  function edge(offset: number, origin: number, length: number, pixels: number): number {
    const point = data.readDoubleLE(offset);

    return Number.isFinite(point) ? clamp(Math.round((point - origin) * pixels / length), 0, pixels) : NaN;
  }

  for (let i = 0; i < data.length; i += 40) {
    const id = data.readDoubleLE(i);

    if (!Number.isSafeInteger(id) || id <= 0 || excluded.has(id)) {
      continue;
    }

    const x = edge(i + 8, bounds.x, bounds.width, size.width);

    const y = edge(i + 16, bounds.y, bounds.height, size.height);

    const width = edge(i + 24, bounds.x, bounds.width, size.width) - x;

    const height = edge(i + 32, bounds.y, bounds.height, size.height) - y;

    const key = [
      x,
      y,
      width,
      height
    ].join(",");

    if (width > 0 && height > 0 && !seen.has(key)) {
      seen.add(key);
      result.push({
        x,
        y,
        width,
        height
      });
    }
  }

  return result;
}
