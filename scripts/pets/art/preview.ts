import sharp from "sharp";

import type createRig from "@/modules/pets/pixi/rig/createRig";

interface IAtlas {
  data: Buffer;
  width: number;
  height: number;
}

interface IPoint {
  x: number;
  y: number;
  u: number;
  v: number;
}

const unit = 256;

// 先按各纹素的透明度加权，再做源覆盖，避免透明边缘混入底色。
function blend(surface: Uint8ClampedArray, offset: number, atlas: IAtlas, u: number, v: number, opacity: number): void {
  const {
    data, width, height
  } = atlas;

  const x = Math.max(0, Math.min(width - 1, u));

  const y = Math.max(0, Math.min(height - 1, v));

  const left = Math.floor(x);

  const top = Math.floor(y);

  const dx = x - left;

  const dy = y - top;

  const a = 4 * (top * width + left);

  const b = left < width - 1 ? a + 4 : a;

  const c = top < height - 1 ? a + 4 * width : a;

  const d = c + b - a;

  const wa = data[a + 3] * (1 - dx) * (1 - dy) * opacity;

  const wb = data[b + 3] * dx * (1 - dy) * opacity;

  const wc = data[c + 3] * (1 - dx) * dy * opacity;

  const wd = data[d + 3] * dx * dy * opacity;

  const source = wa + wb + wc + wd;

  if (!source) {
    return;
  }

  const behind = surface[offset + 3] * (1 - source / 255);

  const total = source + behind;

  for (let i = 0; i < 3; i++) {
    surface[offset + i] =
      (wa * data[a + i] + wb * data[b + i] + wc * data[c + i] + wd * data[d + i] + behind * surface[offset + i]) / total;
  }

  surface[offset + 3] = total;
}

function edge(a: IPoint, b: IPoint, x: number, y: number): number {
  return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
}

// 定点坐标配合左上规则，共边像素只属于一个三角形。
function threshold(a: IPoint, b: IPoint): number {
  return b.y < a.y || (b.y === a.y && b.x > a.x) ? 0 : 1;
}

function triangle(surface: Uint8ClampedArray, atlas: IAtlas, opacity: number, a: IPoint, b: IPoint, c: IPoint, side: number): void {
  const area = edge(a, b, c.x, c.y);

  if (area === 0) {
    return;
  }

  if (area < 0) {
    triangle(surface, atlas, opacity, a, c, b, side);

    return;
  }

  const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x) / unit));

  const maxX = Math.min(side, Math.ceil(Math.max(a.x, b.x, c.x) / unit));

  const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y) / unit));

  const maxY = Math.min(side, Math.ceil(Math.max(a.y, b.y, c.y) / unit));

  const ta = threshold(b, c);

  const tb = threshold(c, a);

  const tc = threshold(a, b);

  for (let row = minY; row < maxY; row++) {
    const y = (row + 0.5) * unit;

    for (let col = minX; col < maxX; col++) {
      const x = (col + 0.5) * unit;

      const wa = edge(b, c, x, y);

      const wb = edge(c, a, x, y);

      const wc = area - wa - wb;

      if (wa >= ta && wb >= tb && wc >= tc) {
        const u = (a.u * wa + b.u * wb + c.u * wc) / area;

        const v = (a.v * wa + b.v * wb + c.v * wc) / area;

        blend(surface, 4 * (row * side + col), atlas, u, v, opacity);
      }
    }
  }
}

/**
 * 与应用共用顶点、三角形索引和透明度，离线生成默认静态图。
 * @param batch 已应用默认毛色和待机姿态的网格。
 * @param png 原画图集。
 * @param size 目标像素宽度。
 * @returns 默认姿态的透明 PNG。
 */
export default async function preview(batch: ReturnType<typeof createRig>, png: Buffer, size = 768): Promise<Buffer> {
  const {
    vertices, indices
  } = batch;

  const side = size * 2;

  const {
    data, info
  } = await sharp(png).ensureAlpha().raw().toBuffer({
    resolveWithObject: true
  });

  const atlas = {
    data,
    width: info.width,
    height: info.height
  };

  const surface = new Uint8ClampedArray(side * side * 4);

  const points: IPoint[] = [];

  for (let i = 0; i < vertices.length; i += 8) {
    points.push({
      x: Math.round(vertices[i] * side),
      y: Math.round(vertices[i + 1] * side),
      u: vertices[i + 2] * atlas.width - 0.5,
      v: vertices[i + 3] * atlas.height - 0.5
    });
  }

  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i];

    const alpha = vertices[a * 8 + 7];

    if (alpha > 0) {
      triangle(surface, atlas, alpha, points[a], points[indices[i + 1]], points[indices[i + 2]], side);
    }
  }

  return sharp(surface, {
    raw: {
      width: side,
      height: side,
      channels: 4
    }
  }).
      resize(size, size).
      png().
      toBuffer();
}
