/** 豚鼠腹部贴地，两侧脚掌轮流跨过支撑脚，躯干左右摆动。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pet from "../definition";
import gait from "../../motion/gait";
import step from "../../motion/step";
import pulse from "../../../utils/math/pulse";

/**
 * 先以鼻尖辨别方向，再压低肩膀快走；刹停时重心落到前掌。
 * @param input 角色和路线时钟。
 * @param time 当前动作秒数。
 * @returns 躯干、四肢和头部的关节值。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const t = time % 4.6;

  const listen = action === "start" ? pulse(t, .02, .32, .54, .88) : 0;

  const braking = action === "stop" ? pulse(t, .57, .94, 1, 1.4) : 0;

  const walk = action === "start" ? pulse(t, .37, 1, 3.88, 4.6) : 1;

  const run = action === "stop" ? 1 - pulse(t, .57, 1.19, 3.84, 4.6) : walk;

  const slow = action === "stalk" || action === "walk";

  const speed = action === "stroll" ? .83 : (action === "trot" ? 1.13 : 1);

  const {
    cycle, scale, angle
  } = gait(input, time * (slow ? .63 : speed), {
    ...pet.motion,

    // 腹部压低时前掌只能小幅前摆，步幅和路线相位同步缩短。
    stride: pet.motion.stride * (stage === 1 ? .83 : .61 + stage * .04)
  });

  const sway = Math.sin(angle) * run;

  const beat = Math.cos(2 * angle - .44 * Math.PI) * run;

  const frame: Record<string, number> = {
    ParamRun: run,
    ParamJump: 0,
    ParamBob: 1.8 * beat + 4 * braking,
    ParamPitch: 3 * sway + 5 * braking,
    ParamHeadX: (3.9 - .6 * stage) * sway + 4 * listen,
    ParamHeadY: 2 * (run + beat) - 4 * listen + (action === "stalk" ? 14 : 0),
    ParamAngleZ: 3 * Math.sin(angle - .3) * run + 5 * listen,
    ParamAngleX: .8 * run,
    ParamEyeBallX: .67,
    ParamEarL: .23 * Math.sin(angle - .57) * run + .46 * listen,
    ParamEarR: .19 * Math.sin(angle - .97) * run - .29 * listen
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id.startsWith("F");

    const near = id.endsWith("L");

    const cycleOffset = (fore === near ? .5 : 0) + (fore ? 0 : .22);

    const foot = step(cycle - cycleOffset, slow ? .72 : .64, slow && !input.gait ? .73 * scale : scale);

    frame[`ParamStep${id}`] = run * foot.distance;
    frame[`ParamLift${id}`] = run * foot.lift * (near ? 18 : 12);
    frame[`ParamTilt${id}`] = run * foot.tilt * (fore ? 21 : 33);
    frame[`ParamPressure${id}`] = run * foot.pressure;
  }

  return frame;
}
