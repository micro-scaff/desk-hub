import type {
  OutputInfo
} from "sharp";

/**
 * 裁剪和模型推理共用的 RGB 原始像素及其尺寸、通道信息。
 */
interface IRawImage {
  data: Buffer;
  info: OutputInfo;
}

export type { IRawImage as default };
