/**
 * 单层图画的局部坐标投影、透明度和网格密度。刚性部件默认只需两个三角形。
 */
interface IPart {
  point: (x: number, y: number) => [number, number];
  alpha?: number;
  columns?: number;
  rows?: number;
}

export type { IPart as default };
