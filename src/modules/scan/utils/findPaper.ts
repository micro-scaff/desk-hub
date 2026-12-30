import type TCorners from "../types/TCorners";
import paperRegions from "./paperRegions";
import refineCorners from "./refineCorners";
import validCorners from "./validCorners";

/**
 * 用较暗的通道抑制高饱和度的桌面、印章和其他彩色物体。
 * @param image 待分析的图像像素。
 * @param image.width 图像宽度。
 * @param image.height 图像高度。
 * @param image.data 按 RGBA 顺序排列的像素数据。
 * @returns 每个像素的纸张亮度值。
 */
function paperTone({
  width, height, data
}: ImageData): Uint8Array {
  const tone = new Uint8Array(width * height);

  for (let i = 0; i < tone.length; i++) {
    const r = data[i * 4];

    const g = data[i * 4 + 1];

    const b = data[i * 4 + 2];

    tone[i] = Math.round(Math.min(r, g, b) * 0.8 + Math.max(r, g, b) * 0.2);
  }

  const smooth = new Uint8Array(tone);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;

      smooth[i] = (tone[i] * 4 + tone[i - 1] + tone[i + 1] + tone[i - width] + tone[i + width]) / 8;
    }
  }

  return smooth;
}

/**
 * 沿四边比较纸内与纸外，任意一边缺乏足够的明暗证据就放弃裁剪。
 * @param corners 待评估的四个纸张角点。
 * @param tone 图像的纸张亮度数据。
 * @param width 图像宽度。
 * @param height 图像高度。
 * @returns 由四边亮度差计算的候选区域得分。
 */
function score(corners: TCorners, tone: Uint8Array, width: number, height: number): number {
  const gap = Math.max(2, Math.min(width, height) * 0.012);

  const samples = 48;

  let area = 0;

  let votes = 0;

  let brightness = 0;

  let contrast = 0;

  function at(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= width || y >= height) {
      return NaN;
    }

    return tone[Math.floor(y) * width + Math.floor(x)];
  }

  for (let side = 0; side < 4; side++) {
    const a = corners[side];

    const b = corners[(side + 1) % 4];

    const dx = b.x - a.x;

    const dy = b.y - a.y;

    const length = Math.hypot(dx, dy);

    if (length < Math.min(width, height) * 0.13) {
      return 0;
    }

    area += a.x * b.y - a.y * b.x;
    const nx = -dy * gap / length;

    const ny = dx * gap / length;

    let matches = 0;

    for (let j = 0; j < samples; j++) {
      const t = 0.04 + 0.92 * (j + 0.5) / samples;

      const x = a.x + dx * t;

      const y = a.y + dy * t;

      const inside = at(x + nx, y + ny);

      const outside = at(x - nx, y - ny);

      if (inside >= 92 && (inside - outside >= 6 || (inside >= 165 && outside - inside >= 6))) {
        matches++;
        brightness += inside;
        contrast += Math.min(1, Math.abs(inside - outside) / 48);
      }
    }

    if (matches < samples * 0.48) {
      return 0;
    }

    votes += matches;
  }

  const coverage = area / (2 * width * height);

  const support = votes / (4 * samples);

  if (coverage < 0.1 || support < 0.71 || brightness / votes < 138) {
    return 0;
  }

  return Math.sqrt(coverage) * support * (0.8 + 0.2 * contrast / votes);
}

/**
 * 比较候选区域四边的明暗差异和面积，选取最可信的纸张轮廓。
 * @param image 用于边界检测的原图或缩略图。
 * @returns 顺时针排列的归一化四角，证据不足时返回空值。
 */
export default function findPaper(image: ImageData): TCorners | null {
  const {
    width, height
  } = image;

  const tone = paperTone(image);

  let best = 0;

  let selected: TCorners | null = null;

  for (const rough of paperRegions(tone, width, height)) {
    const corners = refineCorners(rough, tone, width, height);

    const weight = score(corners, tone, width, height);

    if (weight > best) {
      const normalized = corners.map(({
        x, y
      }) => {
        return {
          x: x / width,
          y: y / height
        };
      }) as TCorners;

      if (validCorners(normalized)) {
        selected = normalized;
        best = weight;
      }
    }
  }

  return selected;
}
