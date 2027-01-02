/**
 * 单层图画的局部坐标投影、透明度和网格密度。刚性部件默认只需两个三角形。
 */
import type IRollView from "./IRollView";

interface IPart {
  view?: IRollView;
  angle?: number;

  /**
   * 把部件局部坐标投影到当前姿态下的绘制位置。
   * @param x 局部横坐标。
   * @param y 局部纵坐标。
   * @returns 投影后的横纵坐标。
   */
  point: (x: number, y: number) => [number, number];
  alpha?: number;

  /** 独立模型的遮挡层级，默认为零。负值后置，正值前置，同层按图集顺序绘制。 */
  depth?: number;
  columns?: number;
  rows?: number;
}

export type { IPart as default };
