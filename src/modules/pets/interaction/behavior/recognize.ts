/** 靠近宠物后的短距离手势识别，使用按身位归一化的采样点。 */
import type {
  IPoint
} from "@/shared/utils/geometry";

type TSample = IPoint & {at: number};

/**
 * 根据绕行角度、来回幅度和速度辨认意图，略过微小抖动与普通穿过。
 * @param samples 最多约两秒的局部轨迹，坐标原点为角色中心。
 * @returns 手势类型，尚未形成有效手势时为空。
 */
export default function recognize(samples: TSample[]): "circle" | "tickle" | "rub" | "tease" | undefined {
  if (samples.length < 5) {
    return;
  }

  const [
    first
  ] = samples;

  const last = samples[samples.length - 1];

  let turns = 0;

  let angle = 0;

  let travel = 0;

  let inside = 0;

  let outside = 0;

  const xs = samples.map(p => {
    return p.x;
  });

  const ys = samples.map(p => {
    return p.y;
  });

  const vertical = Math.max(...ys) - Math.min(...ys) > Math.max(...xs) - Math.min(...xs);

  let peak = vertical ? first.y : first.x;

  let direction = 0;

  let span = 0;

  for (const [
    index,
    point
  ] of samples.entries()) {
    const previous = samples[index - 1] ?? first;

    const radius = Math.hypot(point.x, point.y);

    inside += Number(radius <= .54);
    outside += Number(radius > .55);

    if (radius > .45 && Math.hypot(previous.x, previous.y) > .45) {
      angle += Math.atan2(previous.x * point.y - previous.y * point.x, previous.x * point.x + previous.y * point.y);
    }

    travel += Math.hypot(point.x - previous.x, point.y - previous.y);
    const axis = vertical ? point.y : point.x;

    const delta = axis - peak;

    if (direction * delta > 0 || Math.abs(delta) > .14) {
      if (direction * delta < 0) {
        turns++;
      }

      direction = Math.sign(delta);
      peak = axis;
    }

    span = Math.max(span, Math.abs(point.x - first.x));
  }

  if (Math.abs(angle) > 5.1 && outside >= samples.length * .72) {
    return "circle";
  }

  if (!vertical && Math.abs(angle) < 3 && turns >= 2 && outside >= samples.length * .65 && span > .44) {
    return "tease";
  }

  if (inside >= samples.length * .78 && travel > .68 && turns >= 1) {
    return travel / Math.max(.1, (last.at - first.at) / 1000) > 2.45 ? "tickle" : "rub";
  }
}
