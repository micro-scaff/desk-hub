import type IScanOptions from "./IScanOptions";
import lightMap from "./lightMap";
import paperCast from "./paperCast";
import sharpen from "./sharpen";

export default function enhance(image: ImageData, options: IScanOptions): void {
  const {
    shadow, white, clarity, mode
  } = options;

  if (mode === "original") {
    return;
  }

  const {
    width, height, data
  } = image;

  const [
    redCast,
    blueCast
  ] = paperCast(image);

  const light = shadow > 0 ? lightMap(image) : null;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;

      const r = data[i];

      const g = data[i + 1];

      const b = data[i + 2];

      const gray = 0.299 * r + 0.587 * g + 0.114 * b;

      const red = r - redCast * g;

      const blue = b - blueCast * g;

      const chroma = Math.max(red, g, blue) - Math.min(red, g, blue);

      // 只提升接近中性色的纸底，避免红章、蓝色签字或浅色笔迹被增白抹去。
      const neutral = Math.min(1, Math.max(0, (32 - chroma) / 24));

      const gain = light ? (255 / light(x, y) - 1) * (shadow / 100) * neutral : 0;

      const normalized = gray * (1 + gain);

      const paper = Math.min(1, Math.max(0, (normalized - 145) / 90)) * neutral;

      const lift = Math.min(255 - normalized, white * 0.26) * paper;

      const value = normalized + lift;

      if (mode === "color") {
        const tint = 1 - paper * white / 100;

        data[i] = value + (r - gray) * tint;
        data[i + 1] = value + (g - gray) * tint;
        data[i + 2] = value + (b - gray) * tint;
      } else {
        data[i] = value;
        data[i + 1] = value;
        data[i + 2] = value;
      }
    }
  }

  if (clarity > 0) {
    sharpen(image, clarity);
  }

  if (mode === "mono") {
    for (let i = 0; i < data.length; i += 4) {
      const value = data[i] < 166 ? 0 : 255;

      data[i] = value;
      data[i + 1] = value;
      data[i + 2] = value;
    }
  }
}
