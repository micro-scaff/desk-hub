/** 将桌面、庭院和动作演示映射到猫咪的动作名称。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import type TCatAction from "../TCatAction";

const care = {
  idle: "idle",
  rest: "sleep",
  pet: "nuzzle",
  stretch: "stretch",
  feed: "feed",
  play: "pounce"
} as const;

/**
 * 优先响应主动选择和互动，按起步时的路线速度区分走、跑。
 * @param input 当前桌面指令和可选的手动预览动作。
 * @returns 本帧请求的动作。
 */
export default function selectAction(input: IAvatarProps): TCatAction {
  if (input.catAction && input.catAction !== "idle") {
    return input.catAction;
  }

  if (input.gesture === "carry" || input.gesture === "yawn") {
    return input.gesture;
  }

  if (input.gesture === "tickle") {
    return "cuddle";
  }

  if (input.petting && (input.pose === "idle" || input.pose === "pet")) {
    return "pet";
  }

  if (input.pose === "run") {
    const period = input.gait?.initialPeriod ?? input.gait?.period ?? 0;

    if(period >= 900) {
      return "walk";
    }

    if(period >= 675) {
      return "stroll";
    }

    return period >= 540 ? "trot" : "run";
  }

  return input.catAction ?? care[input.pose];
}
