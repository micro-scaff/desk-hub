import {
  Vector3
} from "three";
import type {
  Mesh,
  SphereGeometry
} from "three";

/**
 * 在局部单位球上塑形，重算法线并将经线接缝两侧与极点处的法线缝合。
 * @param mesh 基础球面。
 * @param reshape 按原始位置就地调整顶点的函数。
 * @returns 调整后的网格。
 */
export default function sculpt<T extends Mesh<SphereGeometry>>(mesh: T, reshape: (point: Vector3) => void): T {
  const {
    geometry
  } = mesh;

  const vertices = geometry.getAttribute("position");

  const point = new Vector3();

  for (let i = 0; i < vertices.count; i++) {
    point.fromBufferAttribute(vertices, i);
    reshape(point);
    vertices.setXYZ(i, point.x, point.y, point.z);
  }

  geometry.computeVertexNormals();
  const normals = geometry.getAttribute("normal");

  const {
    widthSegments: width, heightSegments: height
  } = geometry.parameters;

  const opposite = new Vector3();

  for (let row = 0; row <= height; row++) {
    const first = row * (width + 1);

    if (row === 0 || row === height) {
      for (let j = first; j <= first + width; j++) {
        normals.setXYZ(j, 0, row ? -1 : 1, 0);
      }
    } else {
      point.fromBufferAttribute(normals, first).add(opposite.fromBufferAttribute(normals, first + width)).normalize();
      normals.setXYZ(first, point.x, point.y, point.z);
      normals.setXYZ(first + width, point.x, point.y, point.z);
    }
  }

  return mesh;
}
