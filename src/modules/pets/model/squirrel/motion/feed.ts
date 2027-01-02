/** 松鼠双掌转动橡果，吞咽时放下。 */
import pulse from "../../../utils/math/pulse";

/**
 * 同步口鼻与前爪的食物接触点。
 * @param time 进食时间，单位为秒。
 * @returns 食物、双爪与口鼻关节。
 */
export default function feed(time: number): Record<string, number> {
  const angle = time * Math.PI * 2;

  const swallow = pulse(time % 3.2, 1.8, 2.3, 2.7, 3.2);

  const chew = (.5 - .5 * Math.cos(angle * 3.35)) * (1 - swallow);

  const tilt = 25 * Math.sin(angle / 1.6) * (1 - swallow);

  return {
    ParamFeed: 1,
    ParamHeadY: 9 + 3 * chew - 13 * swallow,
    ParamFoodTilt: tilt,
    ParamTongue: 0,
    ParamAngleZ: -.18 * tilt,
    ParamAngleY: .6 - .82 * swallow,
    ParamEyeBallY: .76,
    ParamEyeLOpen: 1 - swallow,
    ParamEyeROpen: 1 - swallow,
    ParamMouthOpenY: .82 * chew,
    ParamChew: chew,
    ParamLowerFood: 18 * swallow,
    ParamPuff: .79 * (1 - swallow) + .21 * chew,
    ParamEarL: .24 * chew,
    ParamEarR: .27 * swallow,
    ParamSmile: .42
  };
}
