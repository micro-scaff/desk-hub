/** 企鹅短暂腹滑，用喙顶住雪团，松开后雪花四散。 */
import ease from "../../../utils/math/ease";

/**
 * 用同一进度求身体、翅膀和玩具的接触时机。
 * @param time 玩耍经过的秒数。
 * @returns 身体和道具的局部关节值。
 */
export default function play(time: number): Record<string, number> {

  const phase = (time % 2) / 2;

  const slide = ease(phase / .26) * ease((1 - phase) / .23);

  const shove = Math.max(0, 1 - ((phase - .42) / .19) ** 2) ** 2;

  const wave = Math.sin(phase * 8 * Math.PI);

  const spray = Math.max(0, 1 - ((phase - .54) / .11) ** 2);

  return {
    ParamPlay: 1,
    ParamSlide: slide,
    ParamPitch: 5 * slide,
    ParamBob: -7 * slide,
    ParamShift: -8 * slide,
    ParamHeadX: slide * (27 + 24 * shove),
    ParamHeadY: slide * (66 + 10 * shove),
    ParamHeadScale: 1 - .26 * slide,
    ParamAngleX: .62 + .3 * slide,
    ParamAngleZ: 6 * slide - 7 * shove,
    ParamEyeBallX: .84,
    ParamEyeBallY: .84 - .38 * shove,
    ParamWing: 12 + 51 * slide,
    ParamFan: 11 * wave,
    ParamLiftL: (20 + 7 * wave) * slide,
    ParamLiftR: (20 - 7 * wave) * slide,
    ParamRoll: shove,
    ParamSnow: spray
  };
}
