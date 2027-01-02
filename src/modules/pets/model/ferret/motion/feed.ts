/** 雪貂先咬住肉干，再左右撕扯，双掌随口鼻移动。 */
import pulse from "../../../utils/math/pulse";

/**
 * 雪貂先咬住肉干，再左右撕扯，双掌随口鼻移动。
 * @param time 本次动作的有效秒数。
 * @returns 吞咽、口鼻及食物接触动作。
 */
export default function feed(time: number): Record<string, number> {
  const swallow = pulse(time % 3.2, 1.8, 2.3, 2.7, 3.2);

  const active = 1 - swallow;

  const angle = time * Math.PI * 2;

  const bite = active * (.5 - .5 * Math.cos(angle * 2.34));

  const tug = bite * Math.sin(angle * 1.17);

  const spin = -13 * tug;

  return {
    ParamHeadY: 7 - 6 * bite - 10 * swallow,
    ParamHeadX: 12 * tug,
    ParamAngleZ: 10 * tug + spin * .19,
    ParamAngleY: .45 - .64 * swallow,
    ParamLower: 17 * swallow,
    ParamTwist: spin,
    ParamMouthOpenY: .94 * bite,
    ParamEyeBallY: .89,
    ParamEyeLOpen: active - .66 * Math.abs(tug),
    ParamEyeROpen: active - .66 * Math.abs(tug),
    ParamEarL: .21 * bite + .3 * tug,
    ParamEarR: .26 * swallow - .3 * tug
  };
}
