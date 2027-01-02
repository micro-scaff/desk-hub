/** 企鹅左右交替换重，先蹲身再俯冲腹滑，收脚时鳍肢向两侧稳定平衡。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import ease from "../../../utils/math/ease";
import gait from "../../motion/gait";
import pulse from "../../../utils/math/pulse";
import step from "../../motion/step";
import pet from "../definition";

/**
 * 以同一段累计路程驱动双足踏步和腹滑，滑行中冻结路线也会停住后脚摆动。
 * @param input 企鹅年龄、姿态与路线。
 * @param time 试播经过的秒数。
 * @returns 俯身、滑行、回正范围内的全部运动参数。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const start = action === "start";

  const stop = action === "stop";

  const gain = start ? ease((time - .32) / .97) : (stop ? 1 - ease((time - .66) / 1.22) : 1);

  const slow = action === "walk" || action === "stalk";

  const rate = slow ? .66 : (action === "trot" ? 1.34 : 1);

  // 腹滑按路程决定起止，入水前的小步按趾长调整步频。
  const route = gait(input, time * rate, pet.motion);

  const span = (.46 + .03 * stage) * (slow ? .81 : 1);

  const cycle = route.period ? route.cycle / span : route.cycle;

  const angle = 2 * Math.PI * cycle;

  const scale = route.scale * span;

  const glide = action ? pulse(time % 4.3, .39, 1.02, 3, 3.76) : pulse(route.cycle % 5, 2.1, 2.64, 4.09, 4.75);

  const slide = !action || action === "run" ? glide : 0;

  const walk = (1 - slide) * gain;

  const support = slow ? .64 : .56;

  const left = step(cycle, support, scale * walk);

  const right = step(cycle - .5, support, scale * walk);

  const sway = (left.pressure - right.pressure) * walk;

  const rock = Math.cos(2 * angle - .32) * walk;

  const dip = Math.sin(angle - .57) * walk;

  const paddle = (6.5 - .5 * stage) * Math.cos(route.angle);

  const lean = 4 * gain * (1 - gain) * (stop ? 1 : -1);

  const low = action === "stalk" ? 1 : 0;

  return {
    ParamRun: gain,
    ParamSlide: slide,
    ParamShift: -4 * sway - 2 * slide,
    ParamBob: 2 * rock - 6 * walk - 3 * slide + low * 4,
    ParamPitch: 3 * gain - 6 * sway + 4 * lean + 6 * low,
    ParamHeadX: 11 * gain - 3 * sway + 36 * slide + 3 * lean,
    ParamHeadY: 2 * gain + 1.6 * rock + 54 * slide + 13 * low + 5 * lean,
    ParamAngleX: .78 * gain,
    ParamAngleZ: -3 * dip + 7 * slide,
    ParamEyeBallX: .67 * gain,
    ParamEyeBallY: .55 * low,
    ParamTail: .48 * dip,
    ParamWing: 15 * gain + 3 * rock + 38 * slide + 9 * Math.abs(lean),
    ParamFan: (10 - stage) * dip + 6 * slide,
    ParamStepL: left.distance,
    ParamStepR: right.distance,
    ParamLiftL: 14 * left.lift * walk + slide * (20 + paddle),
    ParamLiftR: 10 * right.lift * walk + slide * (20 - paddle),
    ParamTiltL: 27 * left.tilt * walk,
    ParamTiltR: 27 * right.tilt * walk
  };
}
