/** 小蛇进食时的道具接触和重心变化。 */
import ease from "../../../utils/math/ease";

/**
 * 探信、含蛋、抬头、吞咽依次衔接。
 * @param time 本轮动作经过的秒数。
 * @returns 动作和道具的关节值。
 */
export default function feed(time: number): Record<string, number> {
  const beat = time * 2 * Math.PI;

  const t = time % 3.2;

  const bite = ease((t - .35) / .54) * ease((1.66 - t) / .6);

  const lift = ease((t - 1) / .63) * ease((2.82 - t) / .71);

  const swallow = ease((t - 1.49) / .97);

  const closed = ease((t - 1.36) / .33) * ease((2.6 - t) / .35);

  return {
    ParamFeed: 1,
    ParamHeadX: 14 + 4 * bite,
    ParamHeadY: 30 + 42 * bite - 42 * lift,
    ParamAngleZ: -4 * lift,
    ParamAngleX: .15,
    ParamEyeBallY: .87 - lift,
    ParamEyeLOpen: 1 - closed,
    ParamEyeROpen: 1 - closed,
    ParamTongue: ease((.56 - t) / .31) * Math.sin(beat * 1.6) ** 2,
    ParamMouthOpenY: ease((t - .53) / .33) * ease((1.77 - t) / .26),
    ParamEgg: ease((t - .74) / .18),
    ParamSwallow: swallow,
    ParamShell: ease(t / .16) * ease((1.71 - t) / .23)
  };
}
