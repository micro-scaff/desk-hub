/** 仓鼠把籽仁偏向一侧颊囊，再鼓腮吞咽。 */
import pulse from "../../../utils/math/pulse";

/**
 * 仓鼠把籽仁偏向一侧颊囊，再鼓腮吞咽。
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

  const bite = (.5 - .5 * Math.cos(angle * 4.3)) * snack;

  const store = Math.sin(angle / 3.2) * snack;

  return {
    ParamFeed: 1,
    ParamEyeBallY: .68,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamLowerFood: 18 * swallow,
    ParamSmile: .43,
    ParamBob: (1.6 - .23 * stage) * bite,
    ParamHeadY: 7 + 2 * bite - 12 * swallow,
    ParamAngleX: .34 * store,
    ParamAngleY: .5 - .7 * swallow,
    ParamAngleZ: 4 * store,
    ParamCheek: .12 * store,
    ParamMouthOpenY: .59 * bite,
    ParamChew: bite,
    ParamPuff: .68 * snack + .29 * bite,
    ParamFoodTilt: 12 * store,
    ParamEarL: .33 * bite,
    ParamEarR: .32 * swallow
  };
}
