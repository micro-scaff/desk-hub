/** 仓鼠在滚轮内沿交替落地，按实际步幅同步轮辐。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pet from "../definition";
import pulse from "../../../utils/math/pulse";
import stride from "./stride";

/**
 * 仓鼠在滚轮内沿交替落地，按实际步幅同步轮辐。
 * @param input 当前角色。
 * @param time 玩耍秒数。
 * @returns 玩具轨迹和身体姿势。
 */
export default function play(input: IAvatarProps, time: number): Record<string, number> {
  const open = 1 - pulse(time % 4.25, 3.65, 3.77, 3.83, 3.95);

  const angle = time * Math.PI * 2;

  const gait = stride({
    ...input,
    gait: undefined
  }, time);

  return {
    ...gait,
    ParamPlay: 1,
    ParamHeadY: gait.ParamHeadY + 10,
    ParamAngleX: .96,
    ParamBallX: time / pet.motion.period * (256 * .6 * pet.motion.stride / 121) * 180 / Math.PI,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamEyeBallY: .36,
    ParamPuff: .41 + .12 * Math.cos(angle * 3.1),
    ParamSmile: .74,
    ParamMouthOpenY: .38 + .18 * Math.sin(angle * 4.4)
  };
}
