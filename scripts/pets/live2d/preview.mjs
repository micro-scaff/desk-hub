import sharp from "sharp";

import {
  loadMoc,
  ModelInstance
} from "mochi2d";

const size = 768;

const side = size * 2;

const unit = 256;

// 先按各纹素的透明度加权，再做源覆盖，避免透明边缘混入底色。
function blend(surface, offset, atlas, u, v, opacity) {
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
    surface[offset + i] = (wa * data[a + i] + wb * data[b + i] + wc * data[c + i] + wd * data[d + i] + behind * surface[offset + i]) / total;
  }

  surface[offset + 3] = total;
}

function edge(a, b, x, y) {
  return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
}

// 定点坐标配合左上规则，共边像素只属于一个三角形。
function threshold(a, b) {
  return b.y < a.y || (b.y === a.y && b.x > a.x) ? 0 : 1;
}

function triangle(surface, atlas, opacity, a, b, c) {
  const area = edge(a, b, c.x, c.y);

  if (area === 0) {
    return;
  }

  if (area < 0) {
    triangle(surface, atlas, opacity, a, c, b);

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
 * 在 Node 中栅格化模型的默认姿态，按每边两倍分辨率绘制后缩小。
 * @param {Uint8Array} bytes 编译后的宠物 MOC3。
 * @param {Buffer} png 单张透明纹理图集。
 * @returns {Promise<Buffer>} 透明背景的 768 × 768 兜底 PNG。
 */
export default async function preview(bytes, png) {
  const instance = new ModelInstance(loadMoc(bytes));

  const {
    meshes
  } = instance.model;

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

  const order = [
    ...meshes.ids.keys()
  ].toSorted((a, b) => {
    return instance.drawableRenderOrder[a] - instance.drawableRenderOrder[b];
  });

  for (const i of order) {
    if (instance.drawableVisible[i] === 0) {
      continue;
    }

    const xy = instance.drawableVertices[i];

    const uv = meshes.uvs[i];

    const indices = meshes.triangles[i];

    const vertices = [];

    for (let j = 0; j < xy.length; j += 2) {
      vertices.push({
        x: Math.round(((1 + xy[j]) * side * unit) / 2),
        y: Math.round(((1 - xy[j + 1]) * side * unit) / 2),
        u: uv[j] * atlas.width - 0.5,
        v: uv[j + 1] * atlas.height - 0.5
      });
    }

    for (let j = 0; j < indices.length; j += 3) {
      triangle(surface, atlas, instance.drawableOpacity[i], vertices[indices[j]], vertices[indices[j + 1]], vertices[indices[j + 2]]);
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
