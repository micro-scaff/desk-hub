/** 将原画中的骨骼和五官标注映射到图集的逻辑画布。 */
import type ISkin from "../../../model/rig/types/ISkin";
import type ILandmarks from "../types/ILandmarks";
import type IPlate from "../types/IPlate";

/**
 * 将几何标注转换为运行时骨骼，仅导出关节点，分割轮廓留在制图端。
 * @param plan 从物种目录读取的原画标注。
 * @param plate 已切分画板。
 * @returns 对应 256 逻辑画布的分龄几何参数。
 */
export default function geometry(plan: ILandmarks, plate: IPlate): ISkin {
  const scale = plate.unit * 2;

  /**
   * 将交替排列的横纵坐标缩放并对齐画板原点。
   * @param xy 原画中的坐标值。
   * @param i 坐标序号，偶数表示横坐标。
   * @returns 逻辑画布上的坐标值。
   */
  const pair = (xy: number, i: number): number => {
    return xy * scale + plate.origin[i % 2];
  };

  /**
   * 将眼部椭圆转至逻辑画布，保留旋转角度。
   * @param eye 眼部中心、横纵半径和可选的旋转角度。
   * @returns 变换后的椭圆参数。
   */
  const ellipse = (eye: ILandmarks["eyes"][number]): number[] => {
    const [
      x,
      y,
      rx,
      ry,
      angle = 0
    ] = eye;

    return [
      pair(x, 0),
      pair(y, 1),
      rx * scale,
      ry * scale,
      angle
    ];
  };

  const [
    x,
    y,
    w,
    a = 0
  ] = plan.mouth;

  const bones: ISkin["bones"] = {};

  for (const [
    name,
    points
  ] of Object.entries(plan.bones)) {
    if (name !== "head") {
      bones[name] = points.slice(0, 4).map((v, i) => {
        return pair(v, i);
      });
    }
  }

  return {
    scale,
    body: plan.body.map((v, i) => {
      return pair(v, i);
    }),
    head: plan.head.map((v, i) => {
      return pair(v, i);
    }),
    mouth: [
      pair(x, 0),
      pair(y, 1),
      w * scale,
      a
    ],
    eyes: plan.eyes.map(item => {
      return ellipse(item);
    }),
    bones
  };
}
