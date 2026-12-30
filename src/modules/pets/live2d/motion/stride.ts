import type poseFrame from "@/shared/avatar/poseFrame";
import walkCycle from "@/shared/avatar/walkCycle";

/**
 * 让支撑脚抵消每轮 0.6 个画幅的水平位移，肩、头和耳尖依次跟进。
 * @param motion 由桌面路线或预览时钟确定的步相。
 * @returns 四足落点和行进时的附加参数。
 */
export default function stride(motion: ReturnType<typeof poseFrame>): Record<string, number> {
  const gait = walkCycle(motion);

  const result: Record<string, number> = {
    ParamRun: 1,
    ParamBob: gait.bob,
    ParamPitch: gait.pitch * 57,
    ParamHeadY: 5 + gait.head,
    ParamHeadX: 43 + motion.stride * 1.6,
    ParamHeadScale: 0.72,
    ParamAngleX: 0.88,
    ParamAngleZ: 3 + gait.pitch * 36,
    ParamEarL: gait.follow * 0.6,
    ParamEarR: gait.follow * 0.46,
    ParamTail: 0.47 + motion.stride * 0.32,
    ParamTailTip: motion.stride * 0.55 - motion.swing * 0.36
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const step = gait.step(id[0] === "F", id[1] === "L");

    result[`ParamStep${id}`] = step.distance;
    result[`ParamLift${id}`] = step.lift * 22;
    result[`ParamTilt${id}`] = step.tilt * 57;
  }

  return result;
}
