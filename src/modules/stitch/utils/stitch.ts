import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";
import type {
  IAsset
} from "@/shared/utils/image";
import drawOriented from "@/shared/utils/image/drawOriented";

import type IMontage from "../types/IMontage";
import layout from "./layout";

/**
 * 按旋转后的宽高计算拼图布局，逐张解码、绘制并释放位图。
 * @param items 按用户指定顺序排列的原图及旋转方向。
 * @param options 布局、间距、缩放比例和底色。
 * @param signal 在每张图片解码后检查的取消信号。
 * @returns 合成全部图片的预览和导出画布。
 */
export default async function stitch(items: IAsset[], options: IMontage, signal: AbortSignal): Promise<HTMLCanvasElement> {
  const {
    width, height, boxes
  } = layout(items.map(item => {
    return (item.turns ?? 0) % 2 ? {
      width: item.height,
      height: item.width
    } : item;
  }), options);

  const output = createSurface(width, height, options.background);

  const context = getCanvasContext(output);

  context.imageSmoothingQuality = "high";

  for (const [
    index,
    item
  ] of items.entries()) {
    // eslint-disable-next-line no-await-in-loop -- 依次解码以控制大图拼接的内存峰值。
    const image = await createImageBitmap(item.blob);

    try {
      signal.throwIfAborted();
      const box = boxes[index];

      drawOriented(context, image, box, item.turns);
    } finally {
      image.close();
    }
  }

  return output;
}
