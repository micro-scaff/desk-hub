import type {
  MocModel,
  ModelInstance
} from "mochi2d";

interface IBatch {
  vertices: Float32Array<ArrayBuffer>;
  indices: Uint16Array<ArrayBuffer>;
  update: (instance: ModelInstance, colors: Float32Array, left: boolean) => void;
}

/**
 * 将单图集模型按原画层次合并为一个绘制批次，逐帧复用顶点和索引内存。
 * @param model 以网格顺序为固定绘制顺序的宠物模型。
 * @returns 顶点、三角形索引及姿态更新方法。
 */
export default function createBatch(model: MocModel): IBatch {
  const {
    uvs, triangles
  } = model.meshes;

  const count = uvs.reduce((total, uv) => {
    return total + uv.length / 2;
  }, 0);

  // WebGL 2 会把 0xffff 当作图元重启标记。
  if (!count || count > 65_535) {
    throw new Error("宠物模型顶点数超出单批绘制范围");
  }

  const vertices = new Float32Array(count * 8);

  const indices = new Uint16Array(triangles.reduce((total, mesh) => {
    return total + mesh.length;
  }, 0));

  let base = 0;

  let offset = 0;

  // 交错存放位置、图集坐标和颜色，图集坐标只写一次。
  for (const [
    i,
    uv
  ] of uvs.entries()) {
    const mesh = triangles[i];

    for (let j = 0; j < uv.length; j += 2) {
      const pos = base * 8 + j * 4;

      vertices[pos + 2] = uv[j];
      vertices[pos + 3] = uv[j + 1];
    }

    for (const index of mesh) {
      indices[offset++] = index + base;
    }

    base += uv.length / 2;
  }

  const update: IBatch["update"] = (instance, colors, left) => {
    const direction = left ? -1 : 1;

    let pos = 0;

    for (let i = 0; i < uvs.length; i++) {
      const xy = instance.drawableVertices[i];

      const tint = i * 4;

      const alpha = instance.drawableVisible[i] === 0 ? 0 : colors[tint + 3] * instance.drawableOpacity[i];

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
