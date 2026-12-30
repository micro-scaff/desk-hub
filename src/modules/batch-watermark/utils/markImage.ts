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

/**
 * 按图片旋转后的尺寸和相对位置绘制水印，供预览和批量导出共用。
 * @param item 包含原图和手动旋转方向的队列条目。
 * @param mark 要绘制的水印，省略时保留原图供编辑。
 * @returns 按指定方向绘制的图片画布。
 */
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
