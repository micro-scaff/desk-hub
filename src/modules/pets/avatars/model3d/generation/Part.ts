import {
  CatmullRomCurve3,
  Group,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3
} from "three";

import type preset from "../config/preset";
import material from "./material";

/**
 * 每个实例拥有自己的骨架、曲面及材质，关节坐标均相对父节点。
 */
export default class Part extends Group {
  readonly model: ReturnType<typeof preset>;

  readonly cat: boolean;

  constructor(model: ReturnType<typeof preset>, cat: boolean) {
    super();
    this.model = model;
    this.cat = cat;
  }

  /**
   * 在指定局部位置创建子关节。
   * @param x 横向位置。
   * @param y 垂直位置。
   * @param z 纵深。
   * @returns 新关节。
   */
  joint(x: number, y: number, z: number): Part {
    const child = new Part(this.model, this.cat);

    child.position.set(x, y, z);
    this.add(child);

    return child;
  }

  /**
   * 以球面为基底，保留局部坐标供毛色和细节着色。
   * @param color 部件底色。
   * @param x 水平中心。
   * @param y 垂直中心。
   * @param z 深度中心。
   * @param width 横向半径。
   * @param height 纵向半径。
   * @param depth 深度半径。
   * @param finish 表面处理。
   * @param detail 水平分段。
   * @returns 可调整的局部曲面。
   */
  oval(
      color: string, x: number, y: number, z: number,
      width: number, height: number, depth: number,
      finish: Parameters<typeof material>[3] = "coat", detail = 28
  ): Mesh<SphereGeometry, ShaderMaterial> {
    const geometry = new SphereGeometry(1, detail, detail / 2);

    const mesh = new Mesh(geometry, material(this.model, this.cat, color, finish));

    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    this.add(mesh);

    return mesh;
  }

  /**
   * 沿三维样条线扫出渐细的连续曲面，首末端与管身共享顶点。
   * @param color 部件底色。
   * @param radius 管身半径。
   * @param points 依次经过的局部坐标。
   * @param finish 表面处理，尾巴与细线使用不同的端部轮廓。
   * @returns 所生成曲面。
   */
  curve(
      color: string, radius: number, points: Vector3[],
      finish: Parameters<typeof material>[3] = "line"
  ): Mesh<TubeGeometry, ShaderMaterial> {
    const curve = new CatmullRomCurve3(points);

    const tail = finish === "tail";

    const count = tail ? 64 : 20;

    const detail = tail ? 40 : 10;

    const geometry = new TubeGeometry(curve, count, radius, detail);

    const vertices = geometry.getAttribute("position");

    const center = new Vector3();

    const point = new Vector3();

    for (let i = 0; i <= count; i++) {
      const t = i / count;

      curve.getPointAt(t, center);
      const taper = tail ? Math.max(0, (t - 0.865) / 0.135) : Math.abs(2 * t - 1) ** 2;

      const weight = tail ? 0.77 + 0.28 * Math.sin(t * 2) : 1;

      const scale = weight * Math.sqrt(Math.max(0.0001, 1 - taper ** 2));

      const tufts = Math.max(0, Math.min(1, (t - 0.42) / 0.405));

      for (let j = 0; j <= detail; j++) {
        const index = i * (detail + 1) + j;

        const wave = tail && this.model.fluffy ? Math.cos(10 * Math.PI * j / detail - 6.4 * t) : 0;

        const tuftScale = 1 + (this.cat ? 0.045 : 0.121) * wave * tufts;

        point.fromBufferAttribute(vertices, index).sub(center).multiplyScalar(scale * tuftScale).add(center);
        vertices.setXYZ(index, point.x, point.y, point.z);
      }
    }

    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, material(this.model, this.cat, color, finish));

    this.add(mesh);

    return mesh;
  }

  /**
   * 释放当前角色的几何体和材质，重复调用安全。
   * @returns {void} 无返回值。
   */
  dispose(): void {
    this.traverse(child => {
      if (!(child instanceof Mesh)) {
        return;
      }

      child.geometry.dispose();
      child.material.dispose();
    });
    this.clear();
  }
}
