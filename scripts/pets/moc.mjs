import {
  validateMoc,
  writeMoc
} from "mochi2d";

import bindings from "./moc-bindings.mjs";
import mocData from "./moc-data.mjs";

function append(pool, values) {
  const start = pool.length;

  for (const value of values) {
    pool.push(value);
  }

  return start;
}

/**
 * 将分层原画的像素坐标、旋转骨骼和网格关键帧编译为可独立加载的 MOC3。
 * @param {object} recipe 画幅为 256 × 256 的模型配方，正角度表示顺时针旋转。
 * @param {object} recipe.parameters 以参数名索引的有序关键点和默认值。
 * @param {object[]} recipe.bones 父级在前的骨骼，子坐标相对父骨骼原点。
 * @param {object[]} recipe.meshes 从后往前排列的网格，纹理坐标原点在左上角。
 * @returns {Uint8Array} 通过严格校验的模型二进制。
 */
export default function compile({
  parameters, meshes, bones = []
}) {
  const table = bindings(parameters);

  const parents = new Map();

  const rotations = [];

  const frames = [];

  const positions = [];

  const uvs = [];

  const triangles = [];

  function parentOf({
    id, parent
  }) {
    if (parent === undefined) {
      return -1;
    }

    if (!parents.has(parent)) {
      throw new Error(`${id} 的父骨骼 ${parent} 尚未定义`);
    }

    return parents.get(parent);
  }

  const joints = bones.map((bone, index) => {
    const parent = parentOf(bone);

    const origin = parent < 0 ? 128 : 0;

    parents.set(bone.id, index);

    return {
      id: bone.id,
      parent,
      kindIndex: index,
      ...table.bind(bone, rotations, ({
        x, y, angle = 0, scale = 1, opacity = 1
      }) => {
        return {
          angle,
          scale,
          opacity,
          originX: (x - origin) / 128,
          originY: (y - origin) / 128
        };
      })
    };
  });

  const layers = meshes.map((mesh, drawOrder) => {
    const deformer = parentOf(mesh);

    const origin = deformer < 0 ? 128 : 0;

    const vertexCount = mesh.uvs.length / 2;

    const invalidUv = mesh.uvs.some(value => {
      return !Number.isFinite(value);
    });

    const invalidIndex = mesh.indices.some(i => {
      return !Number.isSafeInteger(i) || i < 0 || i >= vertexCount;
    });

    if (!Number.isSafeInteger(vertexCount) || vertexCount < 3 || mesh.indices.length === 0 || invalidUv || invalidIndex) {
      throw new Error(`${mesh.id} 网格顶点或索引无效`);
    }

    if (uvs.length / 2 + vertexCount > 65_535) {
      throw new Error(`${mesh.id} 使模型超出单批绘制的顶点上限`);
    }

    return {
      id: mesh.id,
      deformer,
      vertexCount,
      firstUv: append(uvs, mesh.uvs),
      firstTriangleIndex: append(triangles, mesh.indices),
      triangleIndexCount: mesh.indices.length,
      ...table.bind(mesh, frames, ({
        positions: points, opacity = 1
      }) => {
        if (points.length !== mesh.uvs.length) {
          throw new Error(`${mesh.id} 的关键帧和纹理顶点数不一致`);
        }

        const firstPosition = positions.length;

        for (const point of points) {
          positions.push((point - origin) / 128);
        }

        return {
          drawOrder,
          opacity,
          firstPosition
        };
      })
    };
  });

  const data = mocData({
    table,
    joints,
    rotations,
    layers,
    frames,
    positions,
    uvs,
    triangles
  });

  const bytes = writeMoc(data, {
    version: 3
  });

  const check = validateMoc(bytes, {
    level: "strict"
  });

  if (check.diagnostics.length > 0) {
    throw new Error(check.diagnostics.map(item => {
      return item.message;
    }).join("\n"));
  }

  return bytes;
}
