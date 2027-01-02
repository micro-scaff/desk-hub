/** 定义动作画板中单个姿态的裁切结果。 */

/**
 * 裁切后的 RGBA 纹理和轮廓统计。面积按透明度阈值 24 计算，实色面积取透明度大于 80 的像素。
 */
interface ISheetPiece {
  width: number;
  height: number;
  pixels: Buffer;
  area: number;
  solid: number;
  tone: number[];
  floor: number[];
}

export type { ISheetPiece as default };
