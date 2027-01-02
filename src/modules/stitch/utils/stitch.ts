/**
 * 按旋转后的图片尺寸布置拼图，并在取消或失败时释放合成资源。
 */
import {
  createSurface
} from "@/shared/utils/image";
import type {
  IAsset
} from "@/shared/utils/image";
import drawOriented from "@/shared/utils/image/drawOriented";
import drawAssets from "@/shared/utils/image/drawAssets";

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
  signal.throwIfAborted();
  const {
    width, height, boxes
  } = layout(items.map(item => {
    return (item.turns ?? 0) % 2 ? {
      width: item.height,
      height: item.width
    } : item;
  }), options);

  const output = createSurface(width, height, options.background);

  return drawAssets(output, items, signal, (context, image, item, index) => {
    drawOriented(context, image, boxes[index], item.turns);
  });
}
