/** 将当前时钟的动作和路线翻译成互斥的补绘姿势，切换时先收势再发力。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";

const keys = {
  Walk: 1,
  Run: 2,
  Roll: 3,
  Sleep: 4
};

/**
 * 只在画面交接时切换图层，保持旧道具淡出与新姿势互斥。
 * @param input 已解析宿主动作的实时状态。
 * @returns 选中的动作编号，零表示使用原分层角色。
 */
export default function actionSource(input: IAvatarProps): number {
  const {
    action, pose, gait
  } = input;

  if (action === "roll") {
    return keys.Roll;
  }

  if (pose === "rest" && action !== "pretend") {
    return keys.Sleep;
  }

  // 潜行、起步和刹停保留原分层的压肩与收爪动作。
  if (pose !== "run" || action === "stalk" || action === "start" || action === "stop") {
    return 0;
  }

  if (action) {
    return action === "run" || action === "trot" ? keys.Run : keys.Walk;
  }

  const period = gait?.initialPeriod ?? gait?.period;

  return period !== undefined && period >= 640 ? keys.Walk : keys.Run;
}
