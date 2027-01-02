/** 合成父子关节的局部变换。 */
import type IPart from "../types/IPart";

/**
 * 将子关节的位置、转角和大小合成到父关节坐标系中。
 * @param parent 父关节，缺省时直接投影到画面。
 * @param dx 水平偏移。
 * @param dy 垂直偏移。
 * @param angle 顺时针角度。
 * @param scale 等比缩放。
 * @returns 将局部点映射到画面的函数。
 */
export default function joint(parent: IPart["point"] | undefined, dx: number, dy: number, angle = 0, scale = 1): IPart["point"] {
  const radians = (angle * Math.PI) / 180;

  const c = Math.cos(radians) * scale;

  const s = Math.sin(radians) * scale;

  // 关节链只在姿态更新时合成一次。
  const [
    u,
    v
  ] = parent ? parent(dx, dy) : [
    dx,
    dy
  ];

  const [
    xx,
    xy
  ] = parent ? parent(dx + c, dy + s) : [
    dx + c,
    dy + s
  ];

  const a = xx - u;

  const b = xy - v;

  return (x, y) => {
    return [
      u + a * x - b * y,
      v + b * x + a * y
    ];
  };
}
