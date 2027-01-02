/** 小蛇的探信、盘卧、展颈和伏地游走，进食和玩耍接管蛇信。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import display from "./display";
import feed from "./feed";
import play from "./play";
import stride from "./stride";

/**
 * 将小蛇的行为意图和展示动作换算为关节采样值。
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

  const sway = Math.sin(1.74 * local);

  const flick = Math.max(0, Math.cos(2.35 * local)) ** 6;

  const breath = Math.sin(2.19 * local - .14 * stage);

  const air = action === "breathe" ? 1.72 : 1;

  const focus = pulse(local % 6.86, .72, .92, 1.65, 2.44) - pulse(local % 6.86, 3.67, 4.01, 4.93, 5.77);

  const close = action === "blink" ? pulse(time % 3.79, .21, .55, 1.05, 1.62) : pulse(local % 6.56, 2.7, 2.93, 3.01, 3.21);

  const calm = {
    ParamHeadX: 6 * sway,
    ParamHeadY: 3 * breath * air + 4 * close,
    ParamAngleZ: 4 * sway,
    ParamEyeLOpen: 1 - close,
    ParamEyeROpen: 1 - close ** .82,
    ParamEyeBallX: .74 * focus,
    ParamAngleX: .48 * focus,
    ParamTongue: flick * (.81 + .19 * Math.cos(3 * beat)),
    ParamTail: Math.sin(beat / 2.8 - .32),
    ParamBreath: air * breath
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
        ...feed(time)
      };
    }
    case "play": {
      return {
        ...calm,
        ...play(input.action && input.reduced ? .5 : time)
      };
    }
    case "pet": {
      const touch = Math.sin(4.18 * time + .54);

      const lean = action === "nuzzle" ? pulse(time % 3.31, .18, .84, 1.57, 2.97) : 0;

      return {
        ...calm,
        ParamHeadX: (13 - stage) * touch - 12 * lean,
        ParamHeadY: 12 + 6 * Math.cos(beat) - 12 * lean,
        ParamAngleZ: 14 * touch + 7 * lean,
        ParamTongue: 0
      };
    }
    case "stretch": {
      const extend = pulse(time % 3.89, .13, 1.32, 1.83, 3.28);

      return {
        ...calm,
        ParamStretch: 1,
        ParamHeadX: 27 * extend,
        ParamHeadY: -16 * extend,
        ParamAngleZ: -9 * extend,
        ParamMouthOpenY: .96 * extend,
        ParamTongue: 0,
        ParamEyeLOpen: 1 - extend,
        ParamEyeROpen: 1 - extend
      };
    }
    case "rest": {
      const peek = action === "pretend" ? pulse(time % 4.9, 1.1, 1.48, 2.38, 3.06) : 0;

      const slow = Math.sin(time * 1.43);

      return {
        ParamRest: 1,
        ParamHeadX: 3 + 5 * slow,
        ParamHeadY: 54 + 1.7 * slow - 17 * peek,
        ParamHeadScale: .93,
        ParamAngleZ: 9 + 3 * slow - 9 * peek,
        ParamEyeLOpen: peek,
        ParamEyeROpen: .05 * peek,
        ParamEyeBallX: -.67 * peek,
        ParamTongue: .66 * peek,
        ParamTail: -.8 + .09 * slow,
        ParamBreath: slow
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
