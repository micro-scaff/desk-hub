/** 在支撑和回摆阶段之间连续计算步幅。 */
import ease from "../../utils/math/ease";

interface IStep {
  distance: number;
  lift: number;
  tilt: number;
  pressure: number;
}

/**
 * 支撑期抵消路线位移，回摆期收脚再前伸，使起落两端的水平速度连续。
 * @param cycle 扣除该脚时差后的累计周期。
 * @param support 每个周期中足掌着地的比例。
 * @param scale 当前步幅相对路线步幅的倍数。
 * @returns 足掌相对位移、抬高与转角权重、着地压力。
 */
export default function step(cycle: number, support: number, scale: number): IStep {
  const t = cycle - Math.floor(cycle);

  const swing = Math.max(0, (t - support) / (1 - support));

  const lift = Math.sin(swing * Math.PI) ** 2;

  return {
    distance: 256 * .6 * scale * (support / 2 - t + ease(swing)),
    lift,
    tilt: lift * Math.cos(swing * Math.PI),
    pressure: Math.sin(Math.PI * Math.min(1, t / support)) ** 2
  };
}
