import type {
  IPoint
} from "../geometry";
import type TAnnotation from "./TAnnotation";
import markBounds from "./markBounds";

/**
 * 用奇偶规则判断标注中心是否落在框选或套索路径内。
 * @param mark 待判断的图形或水印。
 * @param path 按绘制顺序排列的选区多边形顶点。
 * @returns 标注中心位于路径内部时为真，空路径返回假。
 */
export default function enclosed(mark: TAnnotation, path: IPoint[]): boolean {
  const box = markBounds(mark);

  const x = box.x + box.width / 2;

  const y = box.y + box.height / 2;

  let last = path.at(-1);

  if (!last) {
    return false;
  }

  let inside = false;

  for (const p of path) {
    if (p.y > y !== last.y > y && x < ((last.x - p.x) * (y - p.y)) / (last.y - p.y) + p.x) {
      inside = !inside;
    }

    last = p;
  }

  return inside;
}
