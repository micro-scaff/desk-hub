/** 雏鸡快速连啄四粒谷物，颗粒随喙抬起。 */
import ease from "../../../utils/math/ease";

/**
 * 按食物的位置联动头颈、喙和眼睛。
 * @param time 进食经过的秒数。
 * @param stage 生长阶段，补偿喙尖到食盆的距离。
 * @returns 身体和道具的局部关节值。
 */
export default function feed(time: number, stage: number): Record<string, number> {
  const growth = stage * 1.7;

  const t = time % 1.76;

  const reach = (t + .18) % .36 - .18;

  const tap = t < 1.26 || t > 1.58 ? Math.abs(t > 1.58 ? t - 1.76 : reach) : .18;

  const peck = 1 - ease((tap - .036) / .135);

  const bite = ease(reach / .05) * ease((.17 - reach) / .075) * Number(t < 1.26);

  const up = ease((t - 1.2) / .18) * ease((1.65 - t) / .16);

  const open = ease((.78 - peck) * 3);

  return {
    ParamFeed: 1,
    ParamHeadScale: .93,
    ParamHeadX: 13 * Math.sin(t * Math.PI * 2 / 1.76),
    ParamHeadY: 13 + 39 * peck + growth - 15 * up,
    ParamAngleY: .4 + .56 * peck - .63 * up,
    ParamBite: bite,
    ParamEyeBallY: .84,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamMouthOpenY: .72 * peck + .31 * bite,
    ParamWing: 14 + 13 * peck,
    ParamPlume: .88 * peck
  };
}
