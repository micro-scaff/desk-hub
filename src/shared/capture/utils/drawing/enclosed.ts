import type {
  IPoint
} from "../geometry";
import type TAnnotation from "./TAnnotation";
import markBounds from "./markBounds";

/** 框选与套索均以对象中心为准，偶奇规则适用于自交的轨迹。 */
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
