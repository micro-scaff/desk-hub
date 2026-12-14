import type {
  IRect
} from "@/shared/utils/geometry";

/** 以最深的颜色通道分离纸白，保留彩墨。阈值附近做软过渡，减少笔画锯齿。 */
export default function signaturePixels({
  width, height, data
}: ImageData, threshold: number, ink: string): IRect {
  const color = Number.parseInt(ink.slice(1), 16);

  let left = width;

  let top = height;

  let right = -1;

  let bottom = -1;

  for (let i = 0; i < data.length; i += 4) {
    const light = Math.min(data[i], data[i + 1], data[i + 2]);

    data[i + 3] *= Math.max(0, Math.min(1, (threshold - light) / 64));

    if (data[i + 3] === 0) {
      continue;
    }

    if (ink) {
      data[i] = (color >> 16) & 255;
      data[i + 1] = (color >> 8) & 255;
      data[i + 2] = color & 255;
    }

    const x = (i / 4) % width;

    const y = Math.floor(i / (4 * width));

    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }

  if (right < 0) {
    throw new Error("没有找到笔迹，请提高提取阈值或更换图片。");
  }

  const padding = Math.max(2, Math.round(Math.min(width, height) * 0.02));

  const x = Math.max(0, left - padding);

  const y = Math.max(0, top - padding);

  return {
    x,
    y,
    width: Math.min(width, right + padding + 1) - x,
    height: Math.min(height, bottom + padding + 1) - y
  };
}
