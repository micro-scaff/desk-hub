import type IAvatarProps from "@/shared/avatar/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";
import walkCycle from "@/shared/avatar/walkCycle";

/**
 * 根据足间距调整步幅，并反向换算步频，让支撑脚抵消路线位移。
 * @param kind 宠物物种。
 * @param phase 路线时钟或预览动作的相位，单位为弧度。
 * @param period 桌面移动 0.6 个画幅所需的毫秒数，省略时采样一轮预览。
 * @returns 四足落点和行进时的附加参数。
 */
export default function stride(kind: IAvatarProps["kind"], phase: number, period?: number): Record<string, number> {
  const cat = kind === "cat";

  const strideScale = cat ? 0.8 : 1;

  const angle = period ? phase / strideScale : phase;

  const motion = poseFrame("run", 0, undefined, 1, angle, false, period ?? (cat ? 960 : 600));

  const gait = walkCycle(motion);

  const result: Record<string, number> = {
    ParamRun: 1,
    ParamBob: gait.bob * (cat ? 0.75 : 1),
    ParamPitch: gait.pitch * 57 * (cat ? 0.66 : 1),
    ParamHeadY: cat ? 15 + gait.head * 0.62 : 5 + gait.head,
    ParamHeadX: cat ? 34 + motion.stride * 1.1 : 43 + motion.stride * 1.6,
    ParamHeadScale: cat ? 0.84 : 0.72,
    ParamAngleX: cat ? 1 : 0.88,
    ParamAngleZ: cat ? 1 + gait.pitch * 26 : 3 + gait.pitch * 36,
    ParamEarL: gait.follow * 0.6,
    ParamEarR: gait.follow * 0.46,
    ParamTail: cat ? 0.24 + motion.stride * 0.23 : 0.47 + motion.stride * 0.32,
    ParamTailTip: cat ? motion.stride * 0.28 - motion.swing * 0.32 : motion.stride * 0.55 - motion.swing * 0.36
  };

  if (cat) {
    result.ParamEyeBallX = 0.65;
  }

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const step = gait.step(id[0] === "F", id[1] === "L");

    result[`ParamStep${id}`] = step.distance * strideScale;
    result[`ParamLift${id}`] = step.lift * (cat ? (id[0] === "F" ? 16 : 13) : 22);
    result[`ParamTilt${id}`] = step.tilt * 57;
  }

  return result;
}
