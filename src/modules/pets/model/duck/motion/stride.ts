/** 小鸭左右脚蹼交替落地，腰侧移重心，换脚时后移鸭尾保持平衡。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import ease from "../../../utils/math/ease";
import gait from "../../motion/gait";
import step from "../../motion/step";
import pet from "../definition";

/**
 * 慢走延长双脚同时着地时间，疾走也保留至少一只脚蹼支撑身体。
 * @param input 小鸭试播动作或桌面路线相位。
 * @param time 当前动作的有效秒数。
 * @returns 两脚蹼、翼根、臀腰和头颈的位置。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const start = action === "start";

  const stop = action === "stop";

  const low = action === "stalk";

  const slow = low || action === "walk";

  const power = action === "run" ? 1.43 : 1;

  const rate = slow ? (low ? .58 : .72) : power + Number(action === "trot") * .21;

  const ramp = Math.max(0, Math.min(1, (time - .29) / .98));

  const elapsed = .98 * ramp ** 3 * (1 - .5 * ramp) + Math.max(0, time - 1.27);

  const gain = start ? ease(ramp) : (stop ? 1 - ease(ramp) : 1);

  const clock = start ? elapsed : (stop ? time - elapsed : time * rate);

  const {
    cycle, angle, scale
  } = gait(input, clock, {
    ...pet.motion,
    stride: pet.motion.stride * (stage === 0 ? .46 : .79) * (slow ? .86 : 1)
  });

  const fraction = slow ? .64 : .56;

  const length = scale * gain;

  const left = step(cycle, fraction, length);

  const right = step(cycle - .5, fraction, length);

  const sway = (left.pressure - right.pressure) * gain;

  const rock = Math.cos(2 * angle - .32) * gain;

  const dip = Math.sin(angle - .57) * gain;

  const settle = 4 * gain * (1 - gain);

  const lean = (start ? -1 : 1) * settle;

  const balance = 1.12 - .12 * stage;

  const h = (low ? .8 : 1) * gain;

  return {
    ParamRun: gain,
    ParamShift: -4 * sway * balance,
    ParamBob: 2 * rock - 6 * gain + 2 * settle + (low ? 4 : 0),
    ParamPitch: 3 * gain - 4 * sway + 6 * lean,
    ParamHeadX: 11 * gain - 3 * sway + 3 * lean,
    ParamHeadY: 2 * gain + 1.6 * rock + 5 * lean + (low ? 14 : 0),
    ParamAngleX: .78 * gain,
    ParamAngleZ: -3 * dip + 4 * lean,
    ParamEyeBallX: .67 * gain,
    ParamEyeBallY: low ? .6 : 0,
    ParamTail: .48 * dip * balance,
    ParamWing: 11 * gain + 3 * rock + 5 * settle + 18 * (power - 1),
    ParamFan: 9 * dip * balance,
    ParamPlume: .37 * Math.sin(2 * angle - .6),
    ParamStepL: left.distance,
    ParamStepR: right.distance,
    ParamLiftL: left.lift * 14 * h,
    ParamLiftR: right.lift * 10 * h,
    ParamTiltL: 27 * left.tilt * h,
    ParamTiltR: 27 * right.tilt * h
  };
}
