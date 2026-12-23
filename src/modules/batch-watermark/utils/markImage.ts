import {
  decodeImage,
  getCanvasContext
} from "@/shared/utils/image";
import {
  paintWatermark
} from "@/shared/utils/watermark";
import type {
  IWatermark
} from "@/shared/utils/watermark";
import type {
  IAsset
} from "@/shared/utils/image";

/** 单图预览和批量处理使用相同的相对位置，横竖图片可以混排。 */
export default async function markImage(item: IAsset, mark?: IWatermark): Promise<HTMLCanvasElement> {
  const canvas = await decodeImage(item.blob, item.turns);

  if (mark) {
    paintWatermark(
        getCanvasContext(canvas),
        {
          x: 0,
          y: 0,
          width: canvas.width,
          height: canvas.height
        },
        mark
    );
  }

  return canvas;
}
