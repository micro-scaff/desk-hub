import {
  validateSource
} from "@/shared/utils/image";
import type {
  IImageInput
} from "@/shared/utils/image";

import type {
  IAsset
} from "../types";

/** 先确认每张原图都可解码，再把整组文件交给编辑区。 */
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
    height,
    turns: 0
  };
}
