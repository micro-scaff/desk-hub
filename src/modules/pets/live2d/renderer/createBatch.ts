import type {
  CubismModel
} from "@framework/model/cubismmodel";

interface IBatch {
  vertices: Float32Array<ArrayBuffer>;
  indices: Uint16Array<ArrayBuffer>;
  update: (colors: Float32Array, left: boolean) => void;
}

/**
 * WebGL 1 将内置模型的单图集网格按固定原画层次合并为一个绘制批次。
 * @param model 已由 Cubism 加载的宠物模型。
 * @returns 可复用的顶点、三角形索引及姿态更新方法。
 */
export default function createBatch(model: CubismModel): IBatch {
  const {
    vertexUvs: uvs, indices: triangles
  } = model.getModel().drawables;

  const count = uvs.reduce((total, uv) => {
    return total + uv.length / 2;
  }, 0);

  if (!count || count > 65_535) {
    throw new Error("宠物模型顶点数超出单批绘制范围");
  }

  const vertices = new Float32Array(count * 8);

  const indices = new Uint16Array(triangles.reduce((total, mesh) => {
    return total + mesh.length;
  }, 0));

  let base = 0;

  let offset = 0;

  // 与 Cubism 的 vertshadersrc.vert 一致，将 Core 的纵向纹理坐标转为图片行序。
  for (const [
    i,
    uv
  ] of uvs.entries()) {
    const mesh = triangles[i];

    for (let j = 0; j < uv.length; j += 2) {
      const pos = base * 8 + j * 4;

      vertices[pos + 2] = uv[j];
      vertices[pos + 3] = 1 - uv[j + 1];
    }

    for (const index of mesh) {
      indices[offset++] = index + base;
    }

    base += uv.length / 2;
  }

  const update: IBatch["update"] = (colors, left) => {
    const direction = left ? -1 : 1;

    let pos = 0;

    // Core 扩大内存后可能替换顶点视图，每帧从模型读取当前视图。
    for (let i = 0; i < model.getDrawableCount(); i++) {
      const xy = model.getDrawableVertexPositions(i);

      const tint = i * 4;

      const alpha = model.getDrawableDynamicFlagIsVisible(i) ? colors[tint + 3] * model.getDrawableOpacity(i) : 0;

      // 隐藏的图层压成零面积三角形，跳过片元采样和混合。
      const scale = alpha > 0 ? direction : 0;

      for (let j = 0; j < xy.length; j += 2) {
        vertices[pos] = xy[j] * scale;
        vertices[pos + 1] = xy[j + 1];
        vertices[pos + 4] = colors[tint];
        vertices[pos + 5] = colors[tint + 1];
        vertices[pos + 6] = colors[tint + 2];
        vertices[pos + 7] = alpha;
        pos += 8;
      }
    }
  };

  return {
    vertices,
    indices,
    update
  };
}
