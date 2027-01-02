/** 龙猫轮换前掌理草，咀嚼时耳尖跟随。 */
import pulse from "../../../utils/math/pulse";

/**
 * 龙猫轮换前掌理草，咀嚼时耳尖跟随。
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

  const turn = Math.sin(angle / 1.6) * snack;

  const bite = (.5 - .5 * Math.cos(angle * 2.25)) * snack;

  return {
    ParamFeed: 1,
    ParamEyeBallY: .68,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamLowerFood: 18 * swallow,
    ParamSmile: .43,
    ParamTailTip: (.84 - .22 * stage) * turn,
    ParamHeadY: 10 + 4 * turn - 12 * swallow,
    ParamAngleY: .32 - .47 * swallow,
    ParamAngleX: -.26 * turn,
    ParamAngleZ: 6 * turn,
    ParamMouthOpenY: .8 * bite,
    ParamChew: bite,
    ParamPuff: .31 * bite,
    ParamFoodTilt: -18 * turn,
    ParamSort: 6 * Math.sin(angle * 2.25) * snack,
    ParamEarL: .22 * turn,
    ParamEarR: .39 * swallow
  };
}
