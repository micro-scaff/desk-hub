import type {
  Size
} from "electron";

/**
 * 贴图可撤销的底图快照，记录原始字节、图像尺寸与灰度和反色开关。
 */
interface IPinBase {
  bytes: Uint8Array;
  size: Size;
  gray: boolean;
  invert: boolean;
}

export type { IPinBase as default };
