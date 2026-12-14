import sharp from "sharp";

import {
  join
} from "node:path";

import {
  inferImage
} from "@/shared/inference";

export async function processImage(bytes: Uint8Array, modelDir: string): Promise<Uint8Array> {
  const source = sharp(bytes);

  const {
    width, height
  } = await source.metadata();

  // MODNet works at multiples of 32, normally with the shorter side near 512.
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
