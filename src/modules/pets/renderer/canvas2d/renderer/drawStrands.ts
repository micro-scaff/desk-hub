/** 绘制部件轮廓上的明暗短绒。 */
import strands from "../generation/strands";
import type Painter from "./Painter";

/**
 * 按半径缓存深浅两层短绒路径，供同一只宠物的不同部件逐帧复用。
 * @param painter 当前宠物使用的绘制器。
 * @param paths 当前形象的路径缓存。
 * @param radius 毛束在部件坐标系内的覆盖半径。
 * @returns {void} 无返回值。
 */
export default function drawStrands(painter: Painter, paths: Map<string, Path2D>, radius: number): void {
  if (!painter.coat.fluffy) {
    return;
  }

  for (const shade of [
    0,
    1
  ]) {
    const key = `fur-${radius}-${shade}`;

    let grain = paths.get(key);

    if (!grain) {
      grain = strands(radius, shade);
      paths.set(key, grain);
    }

    painter.paint(grain, shade ? "#fffaeb38" : "#90432616");
  }
}
