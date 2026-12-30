import type {
  IRect
} from "@/shared/utils/geometry";

/**
 * 按最暗颜色通道分离笔迹，在阈值附近平滑过渡透明度并保留原图的透明区域。
 * @param props 待提取笔迹的图像。
 * @param props.width 图像宽度，单位为像素。
 * @param props.height 图像高度，单位为像素。
 * @param props.data 原地更新透明度和墨色的 RGBA 像素缓冲区。
 * @param threshold 高于或等于该亮度的像素视为纸底。
 * @param ink 替换笔迹的十六进制颜色，空字符串表示保留原色。
 * @returns 包含全部可见笔迹并预留少量边距的裁剪矩形。
 */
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
