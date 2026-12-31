import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";
import walkCycle from "@/shared/avatar/walkCycle";

import gait from "../gait";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 由实际行进距离求四足支撑、抬脚和肩部起伏，预览时才用本地时钟。
 * @param input 当前物种和桌面路线。
 * @param time 走跑预览的有效秒数。
 * @param motion 步态模板、步幅和预览周期。
 * @returns 画幅内的落脚偏移、关节角度与身体姿态。
 */
export default function stride(input: IAvatarProps, time: number, motion: TPetDefinition<"companion">["motion"]): Record<string, number> {
  const dog = motion.run === "dog";

  const {
    angle, scale, period = dog ? 500 : 960
  } = gait(input, time, motion);

  const frame = poseFrame("run", time, undefined, 1, angle, false, period);

  const walk = walkCycle(frame);

  const pace = Math.max(0, Math.min(1, (830 - period) / 320));

  const bob = walk.bob * (dog ? 0.92 : 0.78);

  // 远侧垂耳比近侧稍迟摆动，散步时减小弹跳，猫耳保留左右独立的轻微偏转。
  const trailingEar = Math.cos(2 * angle - 1.94) * (0.45 + 0.55 * pace);

  const result: Record<string, number> = {
    ParamRun: 1,
    ParamBob: bob,
    ParamPitch: walk.pitch * (dog ? 51 : 44),
    ParamHeadY: (dog ? 3 : 4) + walk.head * (dog ? 0.66 : 0.52),
    ParamHeadX: (dog ? 16 : 22) + frame.stride * 1.05,
    ParamAngleX: dog ? 0.86 : 1,
    ParamAngleY: 0.025 * bob,
    ParamAngleZ: (dog ? 2 : 1) + walk.pitch * (dog ? 32 : 22),
    ParamEarL: dog ? walk.follow * 0.75 : walk.follow * 0.46 + frame.stride * 0.09,
    ParamEarR: dog ? trailingEar * 0.48 : walk.follow * 0.33 - frame.stride * 0.09,
    ParamTail: dog ? 0.44 + frame.stride * 0.36 : 0.24 + frame.stride * 0.23,
    ParamTailTip: dog ? Math.sin(angle - 0.74) * 0.69 : frame.stride * 0.28 - frame.swing * 0.32,
    ParamEyeBallX: dog ? 0.46 : 0.65,
    ParamEyeBallY: 0.1 + 0.04 * walk.head,
    ParamEyeLOpen: frame.open,
    ParamEyeROpen: frame.open,
    ParamMouthOpenY: dog ? 0.5 + 0.016 * bob : 0,
    ParamTongue: dog ? 0.39 + walk.follow * 0.08 : 0,
    ParamBreath: 0.14 * Math.sin(2 * angle - 1.2)
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id[0] === "F";

    const near = id[1] === "L";

    const step = walk.step(fore, near);

    // 近侧掌的地面更低，经过支撑脚上方时需补足这段高度。
    const height = (fore ? 15 : 13) + (near ? 7 : 0) + (dog ? 2 : 0);

    result[`ParamStep${id}`] = step.distance * scale;
    result[`ParamPlant${id}`] = 1;
    result[`ParamLift${id}`] = step.lift * (height + 2 * pace);
    result[`ParamTilt${id}`] = step.tilt * (near ? 1 : .74) * 180 / Math.PI;
    result[`ParamFlex${id}`] = step.lift * (2 - step.lift);
    result[`ParamPressure${id}`] = step.pressure;

    result[`Param${fore ? "Shoulder" : "Hip"}${id[1]}`] = step.drive;
  }

  return result;
}
