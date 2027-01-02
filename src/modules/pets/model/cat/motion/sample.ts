/** 按动作分派姿势采样，并叠加来自桌面互动的瞬时表情。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import type TCatAction from "../TCatAction";
import ambient from "./ambient";
import care from "./care";
import contact from "./contact";
import idle from "./idle";
import meow from "./meow";
import posture from "./posture";
import pulse from "./pulse";
import travel from "./travel";
import turn from "./turn";

/**
 * 在独立的生命节奏上采样指定动作。每帧都从全新的关节值开始。
 * @param input 角色的当前输入。
 * @param action 当前演出动作。
 * @param time 本动作的有效秒数。
 * @param clock 跨动作的呼吸、耳尖和眨眼时钟，单位为秒。
 * @returns 尚未合入切换过渡和光标跟随的骨架值。
 */
export default function sample(input: IAvatarProps, action: TCatAction, time: number, clock: number): Record<string, number> {
  const p = ambient(clock, input.stage);

  switch (action) {
    case "idle":
    case "breathe":
    case "blink":
    case "look":
    case "tail": {
      idle(p, action, input.stage, time);

      break;
    }
    case "turn": {
      turn(p, time);

      break;
    }
    case "meow": {
      meow(p, time, input.stage);

      break;
    }
    case "walk":
    case "stroll":
    case "trot":
    case "stalk":
    case "start":
    case "stop":
    case "run": {
      travel(p, input, time, action);

      break;
    }
    case "pet":
    case "nuzzle":
    case "carry":
    case "struggle":
    case "cuddle": {
      contact(p, action, time, Boolean(input.catAction), input.stage);

      break;
    }
    case "feed":
    case "pounce":
    case "lick":
    case "wash":
    case "scratch": {
      care(p, action, time, input.stage);

      break;
    }
    default: {
      posture(p, action, time, input.stage);
    }
  }

  if (input.gesture === "reach") {
    const reach = pulse(time, 0, .26, .43, .93);

    p.ParamStepFR += 26 * reach;
    p.ParamLiftFR += 35 * reach;
    p.ParamTiltFR += 32 * reach;
    p.headX += 5 * reach;
  } else if (input.gesture === "wink") {
    p.eyeR = 0;
    p.eyeL *= .78;
    p.tilt -= 4;
  }

  if (input.petting) {
    p.blush = .82;
    p.eyeL *= .12;
    p.eyeR *= .12;
  }

  return p;
}
