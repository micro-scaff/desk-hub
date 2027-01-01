/** 从本次拖放中提取有意画出的曲线，直线重新定位不触发模仿。 */
import type {
  IPoint
} from "@/shared/utils/geometry";

/**
 * 以等弧长采样再按身位缩小，结果为相对落点的位移。
 * @param path 当前拖动的指针点列。
 * @param size 身位像素。
 * @returns 曲线样本，过短或过直时为空。
 */
export default function trace(path: IPoint[], size: number): IPoint[] {
  if (path.length < 5) {
    return [];
  }

  const [
    first
  ] = path;

  const last = path[path.length - 1];

  let length = 0;

  const lengths = path.map((p, i) => {
    const prev = path[i - 1] ?? p;

    length += Math.hypot(p.x - prev.x, p.y - prev.y);

    return length;
  });

  if (length < size * 1.4 || length < Math.hypot(first.x - last.x, first.y - last.y) * 1.24) {
    return [];
  }

  const scale = Math.min(.7, 4.2 * size / length);

  const result: IPoint[] = [];

  let index = 1;

  for (let step = 1;step <= 12;step++) {
    const at = length * step / 12;

    while (index < path.length - 1 && lengths[index] < at) {
      index++;
    }

    const t = (at - lengths[index - 1]) / Math.max(.001, lengths[index] - lengths[index - 1]);

    const a = path[index - 1];

    const b = path[index];

    result.push({
      x: (a.x + (b.x - a.x) * t - first.x) * scale,
      y: (a.y + (b.y - a.y) * t - first.y) * scale
    });
  }

  return result;
}
