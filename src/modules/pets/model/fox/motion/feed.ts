/** 狐狸左右寻找落果，舌尖连续三次触果，随后收舌抬头。 */
import pulse from "../../../utils/math/pulse";

/**
 * 狐狸左右寻找落果，舌尖连续三次触果，随后收舌抬头。
 * @param time 本次动作的有效秒数。
 * @returns 吞咽、口鼻及食物接触动作。
 */
export default function feed(time: number): Record<string, number> {
  const swallow = pulse(time % 3.2, 1.8, 2.3, 2.7, 3.2);

  const active = 1 - swallow;

  const cycle = (.5 + .5 * Math.cos(time * Math.PI / .4)) * active;

  const lick = pulse(cycle, .15, .9, 1, 2);

  const sweep = Math.cos(time * Math.PI / .8) * active;

  const lap = (1 - (1 - lick) ** 2) * active;

  return {
    ParamHeadX: 8 * sweep,
    ParamHeadY: active * (26 + 11 * lap) - 5 * swallow,
    ParamAngleZ: 8 * sweep,
    ParamAngleY: .69 * active - .22 * swallow,
    ParamTongue: lap,
    ParamMouthOpenY: lap * .9,
    ParamEyeBallX: -.67 * sweep,
    ParamEyeBallY: .97,
    ParamEyeLOpen: 1 - lick,
    ParamEyeROpen: 1 - lick,
    ParamEarL: .42 * lick,
    ParamEarR: .46 * lick
  };
}
