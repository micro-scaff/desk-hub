/** 小熊猫紧抱布偶，两掌托起后慢慢放回腿上。 */

/**
 * 小熊猫紧抱布偶，两掌托起后慢慢放回腿上。
 * @param time 本次动作的有效秒数。
 * @returns 道具轨迹及追视、爪掌动作。
 */
export default function play(time: number): Record<string, number> {
  const angle = time * Math.PI;

  const hug = (.5 - .5 * Math.cos(angle)) ** 1.7;

  const lean = Math.sin(2 * angle);

  return {
    ParamReach: 1,
    ParamHug: hug,
    ParamLean: lean,
    ParamBob: -8 * hug,
    ParamPitch: 4 * lean,
    ParamHeadX: -8 * lean,
    ParamHeadY: 6 - 18 * hug,
    ParamAngleZ: -7 * lean,
    ParamAngleY: .42,
    ParamEyeBallY: .86,
    ParamEyeLOpen: Math.min(1, 4 * (1 - hug)),
    ParamEyeROpen: Math.min(1, 4 * (1 - hug)),
    ParamSmile: hug,
    ParamEarL: .51 * hug,
    ParamEarR: .49 * hug
  };
}
