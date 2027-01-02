/** 雏鸡以一短一长的蹬地步相向前跳，落地时短暂弯腿、收拢翅膀。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import ease from "../../../utils/math/ease";
import gait from "../../motion/gait";
import step from "../../motion/step";
import pet from "../definition";

/**
 * 小步探头时左右交替支撑，快跑由前一脚落地、另一脚蹬起，双脚离地后才上升。
 * @param input 小鸡当前成长阶段、路线与试播动作。
 * @param time 当前动作累计秒数。
 * @returns 脚掌、躯干、翼尖和羽冠的姿势。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const slow = action === "walk" || action === "stalk";

  const start = action === "start";

  const stop = action === "stop";

  const launch = ease((time - .21) / .48);

  const brake = ease((time - .77) / .68);

  const gain = start ? launch : (stop ? 1 - brake : 1);

  const quick = action === "run" ? 1.27 : (action === "trot" ? 1.09 : 1);

  const tempo = slow ? (action === "walk" ? .67 : .51) : quick;

  const {
    cycle, angle, scale
  } = gait(input, time * tempo, {
    ...pet.motion,
    stride: pet.motion.stride * (.59 + .18 * stage) * (slow ? .83 : 1)
  });

  const support = slow ? .57 : .38;

  const delay = slow ? .5 : support;

  const left = step(cycle, support, scale * gain);

  const right = step(cycle - delay, support, scale * gain);

  const air = slow ? 0 : Math.max(0, cycle % 1 - .76) / .24;

  const hop = gain * Math.sin(Math.PI * air) ** 2;

  const balance = (left.pressure - right.pressure) * gain;

  const compress = gain * (1 - 2 * (left.pressure + right.pressure));

  const dip = gain * Math.sin(angle - .57);

  const flick = 4 * gain * (1 - gain);

  const forage = action === "stalk" ? 1 - compress : 0;

  return {
    ParamRun: gain,
    ParamJump: -(13 - stage) * hop,
    ParamShift: -2 * balance,
    ParamBob: 2 * compress - 6 * gain + 3 * flick,
    ParamPitch: 3 * gain - 4 * balance + (stop ? 6 : -4) * flick,
    ParamHeadX: 7 * gain - 3 * balance + 3 * forage,
    ParamHeadY: 2 * gain + 1.6 * compress + 8 * forage + 3 * flick,
    ParamAngleX: .78 * gain,
    ParamAngleY: .38 * forage,
    ParamAngleZ: -3 * dip,
    ParamEyeBallX: .67 * gain,
    ParamEyeBallY: .49 * forage,
    ParamTail: .48 * dip,
    ParamWing: (29 - 2 * stage) * hop + 9 * gain + 3 * compress + 16 * flick,
    ParamFan: 9 * dip,
    ParamPlume: .37 * Math.sin(2 * angle - .6) + .34 * hop,
    ParamStepL: left.distance,
    ParamStepR: right.distance,
    ParamLiftL: 12 * left.lift * gain,
    ParamLiftR: 8 * right.lift * gain,
    ParamTiltL: 27 * left.tilt * gain,
    ParamTiltR: 27 * right.tilt * gain
  };
}
