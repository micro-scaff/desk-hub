/**
 * 为证件排版与图片拼接逐张解码并绘制素材，回收已取消或失败的输出。
 */
import type IAsset from "./IAsset";
import getCanvasContext from "./getCanvasContext";

type TDraw = (context: CanvasRenderingContext2D, image: ImageBitmap, item: IAsset, index: number) => void;

/**
 * 将队列绘制到新建的目标画布。绘图回调结束后立即关闭当前位图。
 * @param canvas 只属于本次合成的画布，任务失败时释放其像素内存。
 * @param items 按绘制顺序排列的素材。
 * @param signal 合成任务被新输入替代时触发的取消信号。
 * @param draw 按工具自身布局绘制当前素材的回调。
 * @returns 全部素材绘制完成后的画布。
 */
export default async function drawAssets(canvas: HTMLCanvasElement, items: IAsset[], signal: AbortSignal, draw: TDraw): Promise<HTMLCanvasElement> {
  try {
    const context = getCanvasContext(canvas);

    context.imageSmoothingQuality = "high";

    for (const [
      index,
      item
    ] of items.entries()) {
      signal.throwIfAborted();
      // eslint-disable-next-line no-await-in-loop -- 释放上一张位图后再解码下一张，控制大图占用。
      const image = await createImageBitmap(item.blob);

      try {
        signal.throwIfAborted();
        draw(context, image, item, index);
      } finally {
        image.close();
      }
    }

    return canvas;
  } catch (error) {
    canvas.width = 0;

    throw error;
  }
}
