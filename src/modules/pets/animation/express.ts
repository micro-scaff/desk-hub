/** 桌宠专属的视线、伸手和眨眼反馈。 */
import type IAvatarProps from "../types/avatar/IAvatarProps";

/**
 * 在各个物种姿势的基础上叠加交互关节，保持正常进食与休息不受光标打扰。
 * @param input 当前角色输入。
 * @param frame 将要绘制的关节参数。
 * @param time 姿势经过秒数。
 * @returns {void} 无返回值。
 */
export default function express(input: IAvatarProps, frame: Record<string, number>, time: number): void {
  const {
    gaze, gesture, facing, pose
  } = input;

  if (input.reduced || (input.action && input.action !== "idle")) {
    return;
  }

  if (gaze?.weight && pose === "idle") {
    const x = (facing === "left" ? -1 : 1) * gaze.x;

    const {
      y, weight
    } = gaze;

    frame.ParamEyeBallX = x * weight;
    frame.ParamEyeBallY = y * weight;
    frame.ParamAngleX = (frame.ParamAngleX ?? 0) * (1 - weight) + x * weight * .68;
    frame.ParamAngleY = y * weight * .33;
    frame.ParamAngleZ += x * weight * 5;
    frame.ParamHeadY += y * weight * 4;
  }

  if (!gesture) {
    return;
  }

  const reach = Math.sin(Math.min(1, time / .95) * Math.PI);

  if (gesture === "reach") {
    frame.ParamStepFR = 35 * reach;
    frame.ParamLiftFR = 39 * reach;
    frame.ParamTiltFR = 38 * reach;
    frame.ParamWing = 56 * reach;
    frame.ParamHeadX = (frame.ParamHeadX ?? 0) + 8 * reach;
    frame.ParamSmile = reach;
  } else if (gesture === "wink") {
    frame.ParamEyeROpen = 0;
    frame.ParamEyeLOpen = .68;
  }
}
