/** 小鸭的扁喙没入浅碗后左右横扫，仰颈吞咽玉米。 */
import ease from "../../../utils/math/ease";

/**
 * 按食物的位置联动头颈、喙和眼睛。
 * @param time 进食经过的秒数。
 * @param stage 生长阶段，补偿喙尖到食盆的距离。
 * @returns 身体和道具的局部关节值。
 */
export default function feed(time: number, stage: number): Record<string, number> {
  const growth = stage * 1.7;

  const t = time % 1.6;

  const sweep = Math.sin((t - .18) * Math.PI * 2 / 1.6);

  const lift = ease((t - .34) / .39) * ease((1.6 - t) / .35);

  const bite = ease((t - .2) / .09) * ease((.98 - t) / .25);

  const swallow = Math.max(0, 1 - ((t - 1.01) / .21) ** 2);

  const open = ease((lift - .09) * 2.7);

  return {
    ParamFeed: 1,
    ParamHeadScale: .93,
    ParamHeadX: 15 * sweep,
    ParamAngleX: .23 * sweep,
    ParamHeadY: 54 + growth - 54 * lift - 8 * swallow,
    ParamAngleY: 1 - 1.3 * lift,
    ParamAngleZ: 6 * sweep,
    ParamBite: bite,
    ParamEyeBallX: .47 * sweep,
    ParamEyeBallY: .76,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamMouthOpenY: .85 * (1 - lift) + .41 * bite,
    ParamWing: 15 - 6 * lift,
    ParamPlume: .62 * sweep
  };
}
