/** 龙猫靠后腿急蹬腾空，蓬尾逆着躯干的俯仰摆动。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pet from "../definition";
import gait from "../../motion/gait";
import step from "../../motion/step";
import pulse from "../../../utils/math/pulse";

/**
 * 前掌先触地，短暂压低肩膀接住体重，尾尖比髋根晚一拍。
 * @param input 角色和路线时钟。
 * @param time 当前动作秒数。
 * @returns 躯干、四肢和头部的关节值。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const b = time % 4.08;

  const start = action === "start";

  const stop = action === "stop";

  const run = start ? pulse(b, .27, .79, 3.61, 4.08) : (stop ? 1 - pulse(b, .46, .97, 3.44, 4.08) : 1);

  const recoil = (start ? pulse(b, 0, .26, .31, .62) : 0) + (stop ? pulse(b, .78, .93, 1.11, 1.38) : 0);

  const slow = action === "walk" || action === "stalk";

  const pace = slow ? .57 : (action === "stroll" ? .81 : 1);

  const timing = action === "trot" ? 1.17 : pace;

  const {
    cycle, scale, angle
  } = gait(input, time * timing, {
    ...pet.motion,

    // 奶鼠贴地小跳，坐姿少年可用后腿更充分地蹬地。
    stride: pet.motion.stride * (stage === 0 ? .52 : .88 - .07 * stage)
  });

  const t = cycle - Math.floor(cycle);

  const support = slow ? .414 : .277;

  const landing = support + .234;

  const u = Math.max(0, (t - landing) / (1 - landing));

  const air = 4 * u * (1 - u);

  const gather = Math.sin(Math.PI * Math.min(1, t / landing));

  const rock = Math.cos(angle - .7);

  const strength = (stage === 1 ? 1 : .85) * run * pace;

  const frame: Record<string, number> = {
    ParamRun: run,
    ParamJump: -29 * air * strength,
    ParamBob: (7 * gather + 2 * rock) * run + 7 * recoil,
    ParamPitch: 5 * rock * run + 4 * recoil,
    ParamHeadX: 1.1 * Math.sin(angle) * run,
    ParamHeadY: (4 * gather + 2 * rock) * run + 3 * recoil + (action === "stalk" ? 16 : 0),
    ParamAngleZ: 4 * rock * strength,
    ParamAngleX: .8 * run,
    ParamEyeBallX: .67,
    ParamEarL: .23 * Math.sin(angle - .57) * run - .38 * recoil,
    ParamEarR: .19 * Math.sin(angle - .97) * run - .28 * recoil,
    ParamTail: .64 * Math.sin(angle - .43) * run - .54 * recoil,
    ParamTailTip: .84 * Math.sin(angle - 1) * run + .67 * recoil
  };

  const order = Object.entries({
    FL: 0,
    FR: .042,
    HL: .192,
    HR: .234
  });

  for (const [
    id,
    delay
  ] of order) {
    const fore = id.startsWith("F");

    const foot = step(cycle - delay, support, input.gait ? scale : scale * pace);

    const extend = fore ? 0 : 5 * (2 * u - 1) * Math.sin(Math.PI * u) ** 2;

    const widen = (id.endsWith("L") ? -3 : 3) * foot.lift;

    frame[`ParamStep${id}`] = run * (foot.distance + widen + extend);
    frame[`ParamLift${id}`] = foot.lift * (fore ? 17 : 21) * run;
    frame[`ParamTilt${id}`] = foot.tilt * (fore ? 21 : 33) * run;
    frame[`ParamPressure${id}`] = foot.pressure * run;
  }

  return frame;
}
