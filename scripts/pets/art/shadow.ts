import type {
  IArt
} from "./types.ts";

/**
 * 绘制以部件关节为原点的椭圆投影，四周留出透明边距。
 * @param add 图层收集器。
 * @param id 投影图层名称。
 * @param rx 横向半径。
 * @param ry 纵向半径。
 * @param padX 水平边距。
 * @param padY 垂直边距。
 * @returns {void} 无返回值。
 */
export default function shadow(add: IArt["add"], id: string, rx: number, ry: number, padX = 1, padY = 1): void {
  const x = rx + padX;

  const y = ry + padY;

  add(id, [
    -x,
    -y,
    2 * x,
    2 * y
  ], `<ellipse rx="${rx}" ry="${ry}" fill="url(#shadow)"/>`);
}
