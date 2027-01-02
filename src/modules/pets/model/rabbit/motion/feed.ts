/** 兔子以门牙连续轻啃胡萝卜，吞咽前先放低食物。 */
import pulse from "../../../utils/math/pulse";

/**
 * 兔子以门牙连续轻啃胡萝卜，吞咽前先放低食物。
 * @param time 进食时钟，单位为秒。
 * @param stage 成长阶段。
 * @returns 口鼻、双掌和食物的联动参数。
 */
export default function feed(time: number, stage: number): Record<string, number> {
  const cycle = time % 3.2;

  const swallow = pulse(cycle, 1.8, 2.3, 2.7, 3.2);

  const snack = 1 - swallow;

  const open = Math.min(1, 1.45 * snack);

  const angle = cycle * 2 * Math.PI;

  const bite = (.5 - .5 * Math.cos(angle * 3.1)) * snack;

  return {
    ParamFeed: 1,
    ParamEyeBallY: .68,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamLowerFood: 18 * swallow,
    ParamSmile: .43,
    ParamTail: .28 * bite + .18 * (1 - stage) * swallow,
    ParamHeadY: 8 + 5 * bite - 12 * swallow,
    ParamAngleY: .45 - .66 * swallow,
    ParamMouthOpenY: .83 * bite,
    ParamChew: bite,
    ParamPuff: .26 * snack + .28 * bite,
    ParamFoodTilt: -5 + 4 * bite,
    ParamEarL: .21 * bite,
    ParamEarR: .14 * bite + .22 * swallow
  };

}
