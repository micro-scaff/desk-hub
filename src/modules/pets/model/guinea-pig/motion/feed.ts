/** 豚鼠咬住叶片横向拉扯，两只前掌随下颌晃动。 */
import pulse from "../../../utils/math/pulse";

/**
 * 豚鼠咬住叶片横向拉扯，两只前掌随下颌晃动。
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

  const bite = (.5 - .5 * Math.cos(angle * 1.65)) * snack;

  const tug = Math.sin(angle * 1.65) * snack;

  return {
    ParamFeed: 1,
    ParamEyeBallY: .68,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamLowerFood: 18 * swallow,
    ParamSmile: .43,
    ParamPitch: (2.4 - .51 * stage) * tug,
    ParamHeadY: 13 - 6 * bite - 17 * swallow,
    ParamHeadX: 5 * tug,
    ParamAngleY: .56 - .72 * swallow,
    ParamAngleZ: -5 * tug,
    ParamMouthOpenY: .77 * bite,
    ParamChew: bite,
    ParamJaw: 3 * tug,
    ParamPuff: .49 * bite,
    ParamFoodTilt: 18 * tug,
    ParamEarL: .43 * tug,
    ParamEarR: -.48 * tug
  };
}
