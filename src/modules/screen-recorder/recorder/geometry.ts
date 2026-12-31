import type {
  IBox
} from "../types";

/**
 * 按真实采集尺寸换算选区，向内取整避免带入相邻像素。编码尺寸取偶数并且不放大原片。
 * @param width 视频源实际像素宽度。
 * @param height 视频源实际像素高度。
 * @param target 输出高度上限，零代表原始尺寸。
 * @param region 相对于显示器的框选范围。
 * @returns 当前帧的裁剪区域和建议编码尺寸。
 */
export default function geometry(width: number, height: number, target: number, region?: IBox): {
  x: number;
  y: number;
  width: number;
  height: number;
  w: number;
  h: number;
} {
  const x = region ? Math.ceil(width * Math.max(0, region.x) - 1e-8) : 0;

  const y = region ? Math.ceil(height * Math.max(0, region.y) - 1e-8) : 0;

  const right = region ? Math.floor(width * Math.min(1, region.x + region.width) + 1e-8) : width;

  const bottom = region ? Math.floor(height * Math.min(1, region.y + region.height) + 1e-8) : height;

  const w = right - x;

  const h = bottom - y;

  if (!(w >= 2 && h >= 2)) {
    throw new Error("录制区域为空，请重新框选。");
  }

  const scale = target > 0 ? Math.min(target / h, 1) : 1;

  return {
    x,
    y,
    w,
    h,
    width: Math.max(2, Math.floor(w * scale / 2) * 2),
    height: Math.max(2, Math.floor(h * scale / 2) * 2)
  };
}
