import {
  createSurface,
  decodeImage,
  getCanvasContext
} from "@/shared/utils/image";

import type {
  IFilters
} from "../types";
import signaturePixels from "./signaturePixels";

/**
 * 旋转并读取签名原图，去除纸底，按需裁掉笔迹外围的空白。
 * @param file 包含手写签名的图片。
 * @param options 笔迹阈值、墨色和裁边设置。
 * @param signal 更换图片或参数后跳过旧任务的取消信号。
 * @param turns 提取前顺时针旋转的直角数。
 * @returns 去除纸底后的透明签名画布。
 */
export default async function filterDocument(
    file: Blob,
    options: IFilters,
    signal: AbortSignal, turns = 0
): Promise<HTMLCanvasElement> {
  const source = await decodeImage(file, turns);

  signal.throwIfAborted();
  const context = getCanvasContext(source);

  const image = context.getImageData(0, 0, source.width, source.height);

  const box = signaturePixels(image, options.threshold, options.ink);

  context.putImageData(image, 0, 0);

  if (!options.trim) {
    return source;
  }

  const output = createSurface(box.width, box.height);

  getCanvasContext(output).drawImage(source, -box.x, -box.y);

  return output;
}
