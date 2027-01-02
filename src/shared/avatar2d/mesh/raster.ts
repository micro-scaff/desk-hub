/** 用当前帧纹理坐标和重心插值颜色绘制带透明度的二维网格。 */
interface IAtlas {
  data: Uint8Array | Uint8ClampedArray;
  width: number;
  height: number;
}

interface IPoint {
  tint: Float32Array;
  x: number;
  y: number;
  u: number;
  v: number;
}

const unit = 256;

// 先按各纹素的透明度加权，再做源覆盖，避免透明边缘混入底色。
function blend(surface: Uint8ClampedArray, offset: number, atlas: IAtlas, u: number, v: number, opacity: number, tint: Float32Array): void {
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
      (Math.min(source * 255, tint[i] * (wa * data[a + i] + wb * data[b + i] + wc * data[c + i] + wd * data[d + i])) + behind * surface[offset + i]) / total;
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

/**
 * 插值三角形像素的颜色和采样位置，反向绕序在光栅化前统一。
 * @param surface 目标像素缓冲。
 * @param atlas 已解码纹理。
 * @param opacity 当前分件的不透明度。
 * @param a 起点。
 * @param b 第二个顶点。
 * @param c 第三个顶点。
 * @param side 画布边长。
 * @param tint 各帧复用的颜色缓冲。
 * @returns {void} 无返回值。
 */
function triangle(surface: Uint8ClampedArray, atlas: IAtlas, opacity: number, a: IPoint, b: IPoint, c: IPoint, side: number, tint: Float32Array): void {
  const area = edge(a, b, c.x, c.y);

  if (area === 0) {
    return;
  }

  if (area < 0) {
    triangle(surface, atlas, opacity, a, c, b, side, tint);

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

        for (let channel = 0; channel < 3; channel++) {
          tint[channel] = (a.tint[channel] * wa + b.tint[channel] * wb + c.tint[channel] * wc) / area;
        }

        blend(surface, 4 * (row * side + col), atlas, u, v, opacity, tint);
      }
    }
  }
}

interface IMesh {
  vertices: Float32Array;
  indices: Uint16Array;
}

/**
 * 以预乘透明度采样分层图集，离线预览和二维降级共用相同的三角形边界与局部染色。
 * @param mesh 顶点、纹理坐标、染色与索引缓冲区。
 * @param atlas 已解码的图集。
 * @returns 将最新网格绘入指定边长的透明像素缓冲区的方法。
 */
export default function raster(mesh: IMesh, atlas: IAtlas): (surface: Uint8ClampedArray, side: number) => void {
  const {
    vertices, indices
  } = mesh;

  const points: IPoint[] = [];

  const tint = new Float32Array(3);

  for (let i = 0; i < vertices.length; i += 8) {
    points.push({
      x: 0,
      y: 0,
      tint: vertices.subarray(i + 4, i + 7),
      u: 0,
      v: 0
    });
  }

  return (surface, side) => {
    surface.fill(0);

    for (const [
      i,
      point
    ] of points.entries()) {

      point.u = vertices[i * 8 + 2] * atlas.width - .5;
      point.v = vertices[i * 8 + 3] * atlas.height - .5;
      point.x = Math.round(vertices[i * 8] * side);
      point.y = Math.round(vertices[i * 8 + 1] * side);
    }

    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i];

      const alpha = vertices[a * 8 + 7];

      if (alpha > 0) {
        triangle(surface, atlas, alpha, points[a], points[indices[i + 1]], points[indices[i + 2]], side, tint);
      }
    }
  };
}
