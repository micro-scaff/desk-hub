import type {
  IImageInput
} from "@/shared/utils/image";

/** 队列只长期保存文件本身与尺寸，预览和导出时逐张解码。 */
interface IAsset extends IImageInput {
  width: number;
  height: number;
  id: string;
  turns: number;
}

export type { IAsset as default };
