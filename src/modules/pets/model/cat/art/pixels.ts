/** 将透明分件表读入一次，所有网格共享像素与色区规则。 */
import sharp from "sharp";

import type TSource from "./TSource";

/**
 * 获取 RGBA 贴图取样函数，清除生成背景的低透明度杂色。
 * @param path 源文件。
 * @param floor 透明阈值。
 * @returns 读取裁切区域的函数。
 */
export default async function pixels(path: string, floor = 3): Promise<TSource> {
  const {
    data, info
  } = await sharp(path).ensureAlpha().raw().toBuffer({
    resolveWithObject: true
  });

  /**
   * 读取一个像素的四个通道。
   * @param x 水平坐标。
   * @param y 垂直坐标。
   * @returns 原始像素。
   */
  function read(x: number, y: number): Buffer {
    const start = (y * info.width + x) * 4;

    return data.subarray(start, start + 4);
  }

  return ([
    left,
    top,
    width,
    height
  ], edit) => {
    const buffer = new Uint8ClampedArray(width * height * 4);

    for (let n = 0; n < width * height; n++) {
      const x = left + n % width;

      const y = top + Math.floor(n / width);

      const dst = buffer.subarray(n * 4, n * 4 + 4);

      dst.set(read(x, y));
      dst[3] = 255 * (dst[3] - floor) / (250 - floor);
      edit?.(dst, x, y, n, read);
    }

    return sharp(buffer, {
      raw: {
        width,
        height,
        channels: 4
      }
    });
  };
}
