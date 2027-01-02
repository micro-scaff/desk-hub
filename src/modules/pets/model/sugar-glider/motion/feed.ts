/** 蜜袋鼯捧蜜杯，舔到花蜜后收舌吞咽。 */
import pulse from "../../../utils/math/pulse";

/**
 * 同步口鼻与前爪的食物接触点。
 * @param time 进食时间，单位为秒。
 * @returns 食物、双爪与口鼻关节。
 */
export default function feed(time: number): Record<string, number> {
  const angle = time * Math.PI * 2;

  const swallow = pulse(time % 3.2, 1.8, 2.3, 2.7, 3.2);

  // 蜜袋鼯将杯子贴在唇下，快速舔两小口后才换一次角度。
  const sip = (.5 + .5 * Math.cos(angle * 2.5)) ** 1.5;

  const chew = sip * (1 - swallow);

  const tilt = 4 * Math.sin(angle / 1.6);

  return {
    ParamFeed: 1,
    ParamHeadY: 2 + 10 * chew - 9 * swallow,
    ParamFoodTilt: tilt,
    ParamTongue: chew,
    ParamAngleZ: -.18 * tilt,
    ParamAngleY: .6 - .82 * swallow,
    ParamEyeBallY: .76,
    ParamEyeLOpen: 1 - swallow,
    ParamEyeROpen: 1 - swallow,
    ParamMouthOpenY: .82 * chew,
    ParamChew: chew,
    ParamLowerFood: 18 * swallow,
    ParamPuff: .34 * (1 - swallow) + .21 * chew,
    ParamEarL: .24 * chew,
    ParamEarR: .27 * swallow,
    ParamSmile: .42
  };
}
