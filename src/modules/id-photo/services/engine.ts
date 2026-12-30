import sharp from "sharp";

import {
  join
} from "node:path";

import {
  inferImage
} from "@/shared/inference";

/**
 * 在推理子进程中按模型要求缩放人像，再将前景蒙版还原到原图尺寸。
 * @param bytes 待分割的人像图片字节。
 * @param modelDir 存放 MODNet 模型的本地目录。
 * @returns 灰度 PNG 蒙版的字节，亮度越高表示前景越不透明。
 */
export async function processImage(bytes: Uint8Array, modelDir: string): Promise<Uint8Array> {
  const source = sharp(bytes);

  const {
    width, height
  } = await source.metadata();

  // 短边尽量接近 512 像素，长边限制在 1024 以内，宽高都对齐 MODNet 要求的 32 的倍数。
  const scale = Math.min(512 / Math.min(width, height), 1024 / Math.max(width, height));

  const size = (dimension: number): number => {
    return Math.max(1, Math.round(dimension * scale / 32)) * 32;
  };

  const image = await source.
      resize(size(width), size(height), {
        fit: "fill"
      }).
      flatten({
        background: "white"
      }).
      toColourspace("srgb").
      raw().
      toBuffer({
        resolveWithObject: true
      });

  const matte = await inferImage(join(modelDir, "modnet.onnx"), image, {
    order: "rgb"
  });

  const pixels = Uint8ClampedArray.from(matte, alpha => {
    return alpha * 255;
  });

  return sharp(pixels, {
    raw: {
      width: image.info.width,
      height: image.info.height,
      channels: 1
    }
  }).resize(width, height, {
    fit: "fill"
  }).toColourspace("b-w").png().toBuffer();
}
