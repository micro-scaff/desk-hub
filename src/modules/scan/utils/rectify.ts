import type IPoint from "../types/IPoint";
import type IScanOptions from "../types/IScanOptions";
import type TCorners from "../types/TCorners";
import validCorners from "./validCorners";

function distance(a: IPoint, b: IPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function bounds(corners: TCorners): TCorners {
  const xs = corners.map(point => {
    return Math.round(point.x);
  });

  const ys = corners.map(point => {
    return Math.round(point.y);
  });

  const left = Math.min(...xs);

  const right = Math.max(...xs);

  const top = Math.min(...ys);

  const bottom = Math.max(...ys);

  return [
    {
      x: left,
      y: top
    },
    {
      x: right,
      y: top
    },
    {
      x: right,
      y: bottom
    },
    {
      x: left,
      y: bottom
    }
  ];
}

/**
 * 从目标像素中心反投影到原图四边形，用双线性插值保留细线和文字边缘。
 * @param source 待裁剪的扫描图像。
 * @param props 裁剪和透视校正参数。
 * @param props.corners 纸张的归一化四角，空值表示保留整图。
 * @param props.perspective 是否将四边形拉直，关闭时裁剪其外接矩形。
 * @returns 校正后的像素数据，未指定四角时直接返回原图。
 */
export default function rectify(source: ImageData, {
  corners, perspective
}: IScanOptions): ImageData {
  if (!corners) {
    return source;
  }

  if (!validCorners(corners)) {
    throw new Error("请调整四个角，确保纸张边界没有交叉或重叠。");
  }

  const {
    width: w, height: h, data
  } = source;

  const pixels = corners.map(({
    x, y
  }) => {
    return {
      x: x * w,
      y: y * h
    };
  }) as TCorners;

  const [
    a,
    b,
    c,
    d
  ] = perspective ? pixels : bounds(pixels);

  const longX = Math.max(distance(a, b), distance(c, d));

  const longY = Math.max(distance(a, d), distance(b, c));

  const scale = Math.min(1, Math.sqrt(40_000_000 / (longX * longY)), 16_384 / Math.max(longX, longY));

  const width = Math.max(1, Math.floor(longX * scale + 1e-8));

  const height = Math.max(1, Math.floor(longY * scale + 1e-8));

  const dx = a.x - b.x + c.x - d.x;

  const dy = a.y - b.y + c.y - d.y;

  const determinant = (b.x - c.x) * (d.y - c.y) - (b.y - c.y) * (d.x - c.x);

  if (Math.abs(determinant) < 1e-8) {
    throw new Error("选区过小，请重新调整纸张范围。");
  }

  const g = (dx * (d.y - c.y) - dy * (d.x - c.x)) / determinant;

  const k = (dy * (b.x - c.x) - dx * (b.y - c.y)) / determinant;

  const ux = b.x * (1 + g) - a.x;

  const uy = b.y * (1 + g) - a.y;

  const vx = d.x * (1 + k) - a.x;

  const vy = d.y * (1 + k) - a.y;

  const image = new ImageData(width, height);

  const output = image.data;

  let index = 0;

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;

      const divisor = 1 + g * u + k * v;

      const sx = Math.min(w - 1, Math.max(0, (a.x + ux * u + vx * v) / divisor - 0.5));

      const sy = Math.min(h - 1, Math.max(0, (a.y + uy * u + vy * v) / divisor - 0.5));

      const left = Math.floor(sx);

      const top = Math.floor(sy);

      const tx = sx - left;

      const ty = sy - top;

      const i = (top * w + left) * 4;

      const j = left === w - 1 ? i : i + 4;

      const below = top === h - 1 ? 0 : w * 4;

      for (let channel = 0; channel < 3; channel++) {
        const l = i + channel;

        const r = j + channel;

        const upper = data[l] * (1 - tx) + data[r] * tx;

        const lower = data[l + below] * (1 - tx) + data[r + below] * tx;

        output[index++] = upper * (1 - ty) + lower * ty;
      }

      output[index++] = 255;
    }
  }

  return image;
}
