import type IImageInput from "./IImageInput";

/**
 * 图片队列保存的原始文件、像素尺寸与独立编号，预览和导出时再解码。
 */
interface IAsset extends IImageInput {
  width: number;
  height: number;
  id: string;
}

export type { IAsset as default };
