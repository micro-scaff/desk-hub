/** 小鸭通过轻摇扁喙、短暂扇翅和脚蹼换重表现探看与休息。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import display from "./display";
import feed from "./feed";
import play from "./play";
import stride from "./stride";

/**
 * 将小鸭的行为意图和展示动作换算为关节采样值。
 * @param input 年龄、姿态、试播动作和桌面路线。
 * @param time 动作内时间，单位为秒。
 * @param local 此物种的呼吸与表情时钟，单位为秒。
 * @returns 本帧的关节与道具参数。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const {
    action, stage, pose
  } = input;

  const beat = 2 * Math.PI * time;

  const breath = Math.sin((2.43 - .13 * stage) * local);

  const show = action === "breathe" ? 1.53 : 1;

  const shut = action === "blink" ? pulse(time % 3.19, .23, .55, .92, 1.34) : pulse(local % 5.18, 2.13, 2.25, 2.32, 2.48);

  const calm = {
    ParamBreath: show * breath,
    ParamEyeLOpen: 1 - shut,
    ParamEyeROpen: 1 - shut ** .84,
    ParamHeadY: -2 * show * breath + 3 * shut,
    ParamWing: (2 + 2 * breath) * show,
    ParamTail: .55 * Math.sin(beat / 2.35),
    ParamPlume: .37 * Math.sin(beat / 2.55)
  };

  switch (pose) {
    case "run": {
      return {
        ...calm,
        ...stride(input, time)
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
        ...play(input.action && input.reduced ? .55 : time)
      };
    }
    case "pet": {
      const sway = Math.sin(5.3 * time + .7);

      const rub = action === "nuzzle" ? pulse(time % 3, .12, .74, 1.46, 2.54) : 0;

      return {
        ...calm,
        ParamAngleX: .48 * sway + .33 * rub,
        ParamAngleY: -.39,
        ParamHeadX: 9 * sway + 10 * rub,
        ParamHeadY: 10 + 4 * sway - 10 * rub,
        ParamAngleZ: 14 * sway - 8 * rub,
        ParamMouthOpenY: .45 + .26 * sway,
        ParamWing: 12 + 5 * sway,
        ParamFan: 7 * sway,
        ParamPlume: .76 * sway,
        ParamSmile: 1
      };
    }
    case "stretch": {
      const spread = Math.sin(beat / 6) ** 2;

      const alternate = Math.sin(beat / 3);

      return {
        ...calm,
        ParamStretch: 1,
        ParamHeadY: 4 - 6 * spread,
        ParamAngleY: -.67 * spread,
        ParamAngleZ: 7 * spread - 9 * alternate,
        ParamEyeLOpen: 1 - spread,
        ParamEyeROpen: 1 - spread,
        ParamMouthOpenY: .89 * spread,
        ParamWing: 13 + 68 * spread,
        ParamFan: 5 * spread + 35 * alternate,
        ParamTail: .92 * spread
      };
    }
    case "rest": {
      const slow = Math.sin(beat / 4.51);

      const peek = action === "pretend" ? pulse(time % 4.37, 1.28, 1.57, 2.31, 2.86) : 0;

      return {
        ParamRest: 1,
        ParamBreath: .77 * slow,
        ParamTail: .08 * slow,
        ParamAngleZ: -16 + 1.8 * slow + 8 * peek,
        ParamAngleX: -.53 + .51 * peek,
        ParamAngleY: .63 - .34 * peek,
        ParamHeadX: -9 + 6 * peek,
        ParamHeadY: 51 + 1.9 * slow - 14 * peek,
        ParamHeadScale: .94,
        ParamPlume: -.83 + .39 * peek,
        ParamWing: -14,
        ParamEyeLOpen: .92 * peek,
        ParamEyeROpen: 0,
        ParamEyeBallX: -.8 * peek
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
