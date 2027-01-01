/** 桌宠专属的视线、抬爪、悬空摆动和表情变化。 */
import type IAvatarProps from "../contracts/IAvatarProps";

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

  if (input.reduced) {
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

  const swing = Math.sin(time * 12);

  const reach = Math.sin(Math.min(1, time / .95) * Math.PI);

  switch (gesture) {
    case "carry": {
      for (const [
        index,
        id
      ] of [
          "FR",
          "FL",
          "HL",
          "HR",
          "L",
          "R"
        ].entries()) {
        const wave = index % 2 === 0 ? swing : -swing;

        frame[`ParamStep${id}`] = 13 * wave;
        frame[`ParamLift${id}`] = 6 + 5 * wave;
        frame[`ParamTilt${id}`] = 14 * wave;
      }

      frame.ParamWing = 32 + 23 * swing;
      frame.ParamAngleZ += 5 * swing;
      frame.ParamTail = .9 * swing;

      break;
    }
    case "reach": {
      frame.ParamStepFR = 35 * reach;
      frame.ParamLiftFR = 39 * reach;
      frame.ParamTiltFR = 38 * reach;
      frame.ParamWing = 56 * reach;
      frame.ParamHeadX = (frame.ParamHeadX ?? 0) + 8 * reach;
      frame.ParamSmile = reach;

      break;
    }
    case "tickle": {
      frame.ParamSmile = 1;
      frame.ParamMouthOpenY = .55 + .3 * swing;
      frame.ParamAngleZ += 7 * Math.sin(time * 22);
      frame.ParamTail = swing;
      frame.ParamWing = 20 + 18 * swing;

      break;
    }
    case "wink": {
      frame.ParamEyeROpen = 0;
      frame.ParamEyeLOpen = .68;

      break;
    }
    default: {
      frame.ParamMouthOpenY = Math.sin(Math.min(1, time / 2) * Math.PI);
      frame.ParamEyeLOpen = .1;
      frame.ParamEyeROpen = .1;

      break;
    }
  }
}
