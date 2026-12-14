import type {
  OutputInfo
} from "sharp";

/** 裁剪和模型推理共用未编码的 RGB 像素及其尺寸信息。 */
interface IRawImage {
  data: Buffer;
  info: OutputInfo;
}

export type { IRawImage as default };
