/** 小熊猫双掌握竹，先转竹节再落齿，咀嚼后放下前爪。 */
import pulse from "../../../utils/math/pulse";

/**
 * 小熊猫双掌握竹，先转竹节再落齿，咀嚼后放下前爪。
 * @param time 本次动作的有效秒数。
 * @returns 吞咽、口鼻及食物接触动作。
 */
export default function feed(time: number): Record<string, number> {
  const swallow = pulse(time % 3.2, 1.8, 2.3, 2.7, 3.2);

  const active = 1 - swallow;

  const angle = time * Math.PI * 2;

  const bite = active * (.5 - .5 * Math.cos(angle * 2.9));

  const spin = 11 * active * Math.sin(angle * 1.15);

  return {
    ParamHeadY: 7 + 4 * bite - 10 * swallow,
    ParamHeadX: -.16 * spin,
    ParamAngleZ: spin * .19,
    ParamAngleY: .45 - .64 * swallow,
    ParamLower: 17 * swallow,
    ParamTwist: spin,
    ParamMouthOpenY: .94 * bite,
    ParamEyeBallY: .89,
    ParamEyeLOpen: active,
    ParamEyeROpen: active,
    ParamEarL: .21 * bite,
    ParamEarR: .26 * swallow
  };
}
