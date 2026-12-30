import type TCorners from "./TCorners";

/**
 * 单页扫描的裁剪四角、透视校正、颜色增强和旋转纠偏设置。
 */
interface IScanOptions {
  corners: TCorners | null;
  perspective: boolean;
  mode: "color" | "original" | "gray" | "mono";
  shadow: number;
  white: number;
  clarity: number;
  auto: boolean;
  angle: number;
  turns: number;
}

export type { IScanOptions as default };
