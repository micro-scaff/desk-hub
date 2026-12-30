import type IAvatarProps from "@/shared/avatar/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";
import walkCycle from "@/shared/avatar/walkCycle";

/**
 * 由实际行进距离求四足支撑、抬脚和肩部起伏，预览时才用本地时钟。
 * @param input 当前物种和桌面路线。
 * @param time 走跑预览的有效秒数。
 * @returns 画幅内的落脚偏移、关节角度与身体姿态。
 */
export default function stride(input: IAvatarProps, time: number): Record<string, number> {
  const dog = input.kind === "dog";

  const route = input.reduced || input.paused ? undefined : input.gait;

  // 缩短步幅时反向提高步频。支撑脚仍每轮路线抵消 0.6 个画幅，
  // 同侧前后爪在慢走与小跑的过渡步频下也能留出一只脚掌的位置。
  const scale = dog ? 0.75 : 0.77;

  const period = route?.period ?? (dog ? 500 : 960);

  const angle = route ? route.phase() / scale : 2 * Math.PI * time / (dog ? 0.6 : 0.8);

  const motion = poseFrame("run", time, undefined, 1, angle, false, period);

  const gait = walkCycle(motion);

  const pace = Math.max(0, Math.min(1, (830 - period) / 320));

  const bob = gait.bob * (dog ? 1.13 : 0.74);

  // 远侧垂耳比近侧稍迟摆动，散步时减小弹跳，猫耳保留左右独立的轻微偏转。
  const trailingEar = Math.cos(2 * angle - 1.94) * (0.45 + 0.55 * pace);

  const result: Record<string, number> = {
    ParamRun: 1,
    ParamBob: bob,
    ParamPitch: gait.pitch * (dog ? 58 : 38),
    ParamHeadY: (dog ? 12 : 15) + gait.head * (dog ? 0.96 : 0.62),
    ParamHeadX: (dog ? 33 : 34) + motion.stride * 1.05,
    ParamHeadScale: dog ? 0.8 : 0.84,
    ParamAngleX: dog ? 0.86 : 1,
    ParamAngleY: 0.025 * bob,
    ParamAngleZ: (dog ? 2 : 1) + gait.pitch * (dog ? 38 : 26),
    ParamEarL: dog ? gait.follow * 0.75 : gait.follow * 0.46 + motion.stride * 0.09,
    ParamEarR: dog ? trailingEar * 0.48 : gait.follow * 0.33 - motion.stride * 0.09,
    ParamTail: dog ? 0.44 + motion.stride * 0.36 : 0.24 + motion.stride * 0.23,
    ParamTailTip: dog ? Math.sin(angle - 0.74) * 0.69 : motion.stride * 0.28 - motion.swing * 0.32,
    ParamEyeBallX: dog ? 0.46 : 0.65,
    ParamEyeBallY: 0.1 + 0.04 * gait.head,
    ParamEyeLOpen: motion.open,
    ParamEyeROpen: motion.open,
    ParamMouthOpenY: dog ? 0.5 + 0.016 * bob : 0,
    ParamTongue: dog ? 0.39 + gait.follow * 0.08 : 0,
    ParamBreath: 0.14 * Math.sin(2 * angle - 1.2)
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id[0] === "F";

    const step = gait.step(fore, id[1] === "L");

    const height = dog ? (fore ? 19 : 16) : (fore ? 15 : 12);

    result[`ParamStep${id}`] = step.distance * scale;
    result[`ParamLift${id}`] = step.lift * (height + 3 * pace);
    result[`ParamTilt${id}`] = step.tilt * (fore ? 65 : 49);
    result[`ParamPressure${id}`] = step.pressure;

    if (fore) {
      result[`ParamShoulder${id[1]}`] = step.distance / 48;
    }
  }

  return result;
}
