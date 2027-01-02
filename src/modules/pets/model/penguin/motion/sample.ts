/** 企鹅直立时双鳍维持平衡，滑行时收腿，玩雪与进食分别跟随雪团和鱼。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import display from "./display";
import feed from "./feed";
import play from "./play";
import stride from "./stride";

/**
 * 将企鹅的行为意图和展示动作换算为关节采样值。
 * @param input 年龄、姿态、试播动作和桌面路线。
 * @param time 动作内时间，单位为秒。
 * @param local 此物种的呼吸与表情时钟，单位为秒。
 * @returns 本帧的关节与道具参数。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const {
    action, stage, pose
  } = input;

  const breath = Math.sin((2.1 - .12 * stage) * local);

  const close = action === "blink" ? pulse(time % 3.74, .16, .51, 1.08, 1.49) : pulse(local % 5.66, 3.3, 3.49, 3.58, 3.74);

  const air = action === "breathe" ? 1.72 : 1;

  const calm = {
    ParamBreath: air * breath,
    ParamEyeLOpen: 1 - close,
    ParamEyeROpen: 1 - close ** .93,
    ParamHeadY: -2 * breath * air + 4 * close,
    ParamWing: 3 + 3 * breath * air,
    ParamTail: .42 * Math.sin(2.13 * local),
    ParamPlume: .33 * Math.sin(2.45 * local)
  };

  switch (pose) {
    case "run": {
      return {
        ...calm,
        ...stride(input, action === "run" && input.reduced ? 1.2 : time)
      };
    }
    case "feed": {
      return {
        ...calm,
        ...feed(time, stage)
      };
    }
    case "play": {
      return {
        ...calm,
        ...play(input.action && input.reduced ? .84 : time)
      };
    }
    case "pet": {
      const rub = Math.sin(4.55 * time + .7);

      const lean = action === "nuzzle" ? pulse(time % 3.59, .17, .69, 1.71, 2.92) : 0;

      return {
        ...calm,
        ParamAngleX: .48 * rub,
        ParamAngleY: -.39,
        ParamHeadX: 9 * rub - 11 * lean,
        ParamHeadY: 10 + 4 * rub - 9 * lean,
        ParamAngleZ: 9 * rub + 11 * lean,
        ParamMouthOpenY: .45 + .26 * rub,
        ParamWing: -29 - 7 * rub,
        ParamFan: 7 * rub,
        ParamSmile: 1
      };
    }
    case "stretch": {
      const spread = pulse(time % 4.33, .2, 1.54, 2.12, 3.47);

      return {
        ...calm,
        ParamStretch: 1,
        ParamHeadY: 4 - 6 * spread,
        ParamAngleY: -.67 * spread,
        ParamAngleZ: 7 * spread,
        ParamMouthOpenY: .89 * spread,
        ParamEyeLOpen: 1 - spread,
        ParamEyeROpen: 1 - spread,
        ParamWing: 13 + 68 * spread,
        ParamFan: 5 * spread,
        ParamTail: .92 * spread
      };
    }
    case "rest": {
      const slow = Math.sin(1.39 * time);

      const peek = action === "pretend" ? pulse(time % 4.7, 1.28, 1.81, 2.62, 3.13) : 0;

      return {
        ParamRest: 1,
        ParamBreath: .77 * slow,
        ParamTail: .08 * slow,
        ParamAngleZ: 1.8 * slow + 12 * peek,
        ParamAngleX: .45 * peek,
        ParamAngleY: .63 - .45 * peek,
        ParamHeadY: 19 + 1.9 * slow - 11 * peek,
        ParamHeadScale: .94,
        ParamPlume: -.83,
        ParamWing: -26,
        ParamFan: 9 * peek,
        ParamEyeLOpen: 0,
        ParamEyeROpen: .96 * peek,
        ParamEyeBallX: .84 * peek
      };
    }
    default: {
      return {
        ...calm,
        ...display(input, time)
      };
    }
  }
}
