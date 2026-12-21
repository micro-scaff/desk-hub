import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";
import type {
  IAsset
} from "@/shared/utils/image";

import type IMontage from "../types/IMontage";
import layout from "./layout";

/** 逐张解码并立即释放位图，避免把整批的像素缓冲区同时留在内存中。 */
export default async function stitch(items: IAsset[], options: IMontage, signal: AbortSignal): Promise<HTMLCanvasElement> {
  const {
    width, height, boxes
  } = layout(items, options);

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

      context.drawImage(image, box.x, box.y, box.width, box.height);
    } finally {
      image.close();
    }
  }

  return output;
}
