/** 鹦鹉悬飞时翼根先发力，飞羽、胸腹、冠羽与尾羽依次跟随。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import ease from "../../../utils/math/ease";
import gait from "../../motion/gait";
import pet from "../definition";

/**
 * 起飞前先俯身，降落时先扇翅减速再展足。路线暂停后翼尖和躯干在同一相位停住。
 * @param input 飞行模式、成长阶段与路线时钟。
 * @param time 试播累计秒数。
 * @returns 双翼、头颈、飞行高度和羽毛角度。
 */
export default function flight(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const start = action === "start";

  const stop = action === "stop";

  const low = action === "stalk";

  const gain = start ? ease((time - .26) / .83) : (stop ? 1 - ease((time - .51) / 1.24) : 1);

  const tempo = action === "walk" ? .74 : (low ? .83 : 1);

  const rush = action === "trot" ? 1.2 : (action === "run" ? 1.43 : 1);

  const phase = gait(input, time * tempo * rush, pet.motion).angle;

  const lift = Math.cos(phase);

  const glide = action === "walk" ? .51 + .49 * Math.sin(1.72 * time) ** 2 : 1;

  const land = 4 * gain * (1 - gain);

  const feathers = (58 - stage) * lift * glide;

  return {
    ParamRun: gain,
    ParamJump: (-32 + 5 * Math.cos(phase - .25) + (low ? 11 : 0)) * gain,
    ParamPitch: (22 + 3 * Math.cos(phase - .8)) * gain - 5 * land,
    ParamHeadX: (30 + 1.5 * lift) * gain,
    ParamHeadY: (32 - 2 * Math.cos(phase - .66)) * gain + 7 * land,
    ParamAngleX: .78 * gain,
    ParamAngleZ: (-2 + 2 * lift) * gain,
    ParamEyeBallX: .68 * gain,
    ParamEyeBallY: low ? .63 : .35 * land,
    ParamTail: Math.sin(phase - 1.24) * .72 * gain - .4 * land,
    ParamWing: (85 + feathers) * gain + 19 * land,
    ParamFan: Math.sin(phase - .63) * gain,
    ParamPlume: (-.67 + .22 * lift) * gain + .46 * land
  };
}
