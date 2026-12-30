import validateSource from "./validateSource";
import type IImageInput from "./IImageInput";
import type IAsset from "./IAsset";

/**
 * 校验原图格式、解码能力和分辨率，读取尺寸后立即释放位图。
 * @param input 待加入队列的图片内容、名称和方向。
 * @returns 保留输入信息并附加独立编号和原始像素尺寸的队列条目。
 */
export default async function readAsset(input: IImageInput): Promise<IAsset> {
  validateSource(input.blob);
  const bitmap = await createImageBitmap(input.blob).catch(() => {
    throw new Error(`无法打开「${input.name}」，请检查文件内容。`);
  });

  const {
    width, height
  } = bitmap;

  bitmap.close();

  if (width * height > 40_000_000 || Math.max(width, height) > 16_384) {
    throw new Error(`「${input.name}」分辨率过高，请先缩小图片。`);
  }

  return {
    ...input,
    id: crypto.randomUUID(),
    width,
    height
  };
}
