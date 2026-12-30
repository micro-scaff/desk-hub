import {
  canvasBytes,
  decodeImage,
  getCanvasContext
} from "@/shared/utils/image";

/**
 * 用本地人像模型生成蒙版，保留原图中已有的透明区域。
 * @param blob 待处理的原始照片。
 * @param signal 换图或调整方向时用于中止后续处理的信号。
 * @param turns 推理前顺时针旋转的直角数。
 * @returns 按旋转后分辨率生成的透明人像画布。
 */
export default async function separatePortrait(blob: Blob, signal: AbortSignal, turns = 0): Promise<HTMLCanvasElement> {
  const photo = await decodeImage(blob, turns);

  // 用户可能在解码、编码或推理期间换图。每个耗时步骤结束后都检查任务是否仍有效。
  signal.throwIfAborted();
  const bytes = await canvasBytes(photo);

  signal.throwIfAborted();
  const output = await window.deskHub.cutout(bytes);

  signal.throwIfAborted();
  const context = getCanvasContext(photo, {
    willReadFrequently: true
  });

  const mask = await createImageBitmap(new Blob([
    new Uint8Array(output)
  ], {
    type: "image/png"
  }));

  let image: ImageData;

  try {
    signal.throwIfAborted();
    image = context.getImageData(0, 0, photo.width, photo.height);
    context.drawImage(mask, 0, 0, photo.width, photo.height);
  } finally {
    mask.close();
  }

  const matte = context.getImageData(0, 0, photo.width, photo.height);

  let foreground = 0;

  // 灰度蒙版的三个颜色通道相同，取红色通道作为透明度上限，保留原图已有的透明区域。
  for (let offset = 0; offset < image.data.length; offset += 4) {
    const alpha = Math.min(image.data[offset + 3], matte.data[offset]);

    image.data[offset + 3] = alpha;

    if (alpha > 128) {
      foreground++;
    }
  }

  // 前景不足总面积的 0.5% 时提示换图，避免导出几乎只有底色的照片。
  if (foreground < photo.width * photo.height * 0.005) {
    throw new Error("没有识别到清晰的人像，请换用正面单人照片。");
  }

  context.putImageData(image, 0, 0);

  return photo;
}
