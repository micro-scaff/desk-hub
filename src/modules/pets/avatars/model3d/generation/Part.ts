import {
  CatmullRomCurve3,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3
} from "three";

type TPoint = [number, number, number];

/**
 * 角色局部关节。球面和样条管均在父节点坐标中构造。
 */
export default class Part extends Group {
  private released = false;

  /**
   * 创建相对父节点定位的子关节。
   * @param x 横向位置。
   * @param y 垂直位置。
   * @param z 纵深。
   * @returns 子关节。
   */
  joint(x: number, y: number, z: number): Part {
    const child = new Part();

    child.position.set(x, y, z);
    this.add(child);

    return child;
  }

  /**
   * 创建柔和椭球。
   * @param color 当前部位颜色。
   * @param center 中心。
   * @param size 三轴半径。
   * @param detail 水平分段。
   * @returns 局部曲面。
   */
  oval(color: string, center: TPoint, size: TPoint, detail = 24): Mesh<SphereGeometry, MeshStandardMaterial> {
    const part = new Mesh(new SphereGeometry(1, detail, detail / 2), new MeshStandardMaterial({
      color,
      roughness: 0.89
    }));

    part.position.set(...center);
    part.scale.set(...size);
    this.add(part);

    return part;
  }

  /**
   * 创建圆滑样条管，适用于嘴角与尾巴。
   * @param color 颜色。
   * @param radius 半径。
   * @param points 三维控制点。
   * @returns {void} 无返回值。
   */
  curve(color: string, radius: number, points: TPoint[]): void {
    const curve = new CatmullRomCurve3(points.map(point => {
      return new Vector3(...point);
    }));

    const part = new Mesh(new TubeGeometry(curve, 18, radius, 12), new MeshStandardMaterial({
      color
    }));

    this.add(part);
  }

  /**
   * 释放当前角色的几何体和材质。
   * @returns {void} 无返回值。
   */
  dispose(): void {
    if (this.released) {
      return;
    }

    this.released = true;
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
