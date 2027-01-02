/** 雏鸡下蹲时膝部蓄力，抬头后额羽和短尾接着轻颤。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import display from "./display";
import feed from "./feed";
import play from "./play";
import stride from "./stride";

/**
 * 将雏鸡的行为意图和展示动作换算为关节采样值。
 * @param input 年龄、姿态、试播动作和桌面路线。
 * @param time 动作内时间，单位为秒。
 * @param local 此物种的呼吸与表情时钟，单位为秒。
 * @returns 本帧的关节与道具参数。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const {
    action, stage, pose
  } = input;

  const beat = time * 2 * Math.PI;

  const breath = Math.sin((3.39 - .24 * stage) * local);

  const air = action === "breathe" ? 1.64 : 1;

  const t = time % 3.38;

  const double = pulse(t, .22, .49, .61, .92) + pulse(t, 1.08, 1.19, 1.25, 1.41);

  const close = action === "blink" ? double : pulse(local % 4.39, 2.6, 2.7, 2.77, 2.94);

  const calm = {
    ParamBreath: breath * air,
    ParamEyeLOpen: 1 - close,
    ParamEyeROpen: 1 - close ** .89,
    ParamHeadY: -2 * breath * air + 4 * close,
    ParamWing: 2 + 2 * breath,
    ParamTail: .48 * Math.sin(3.66 * local - .5),
    ParamPlume: .53 * Math.sin(3.27 * local) + .31 * close
  };

  switch (pose) {
    case "run": {
      return {
        ...calm,
        ...stride(input, action === "run" && input.reduced ? .29 : time)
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
        ...play(input.action && input.reduced ? .5 : time)
      };
    }
    case "pet": {
      const rub = Math.sin(5.83 * time + .7);

      const fluff = Math.sin(beat * 4);

      const lean = action === "nuzzle" ? pulse(t, .11, .53, 1.44, 2.88) : 0;

      return {
        ...calm,
        ParamAngleX: .48 * rub + .24 * lean,
        ParamAngleY: -.39,
        ParamHeadX: 9 * rub + 9 * lean,
        ParamHeadY: 10 + 4 * rub + 3 * fluff - 10 * lean,
        ParamAngleZ: 9 * rub + 7 * lean,
        ParamMouthOpenY: .45 + .26 * rub + .18 * fluff,
        ParamWing: 12 + 5 * rub + 8 * fluff,
        ParamFan: 7 * rub,
        ParamPlume: .76 * rub + .76 * fluff,
        ParamSmile: 1
      };
    }
    case "stretch": {
      const spread = pulse(t, .16, 1.12, 1.78, 2.95);

      return {
        ...calm,
        ParamStretch: 1,
        ParamHeadY: 4 - 6 * spread,
        ParamAngleY: -.67 * spread,
        ParamAngleZ: 7 * spread,
        ParamMouthOpenY: .89 * spread,
        ParamEyeLOpen: 1 - spread,
        ParamEyeROpen: 1 - spread,
        ParamWing: 13 + (92 + 13 * Math.sin(3 * beat)) * spread,
        ParamFan: 5 * spread,
        ParamTail: .92 * spread
      };
    }
    case "rest": {
      const slow = Math.sin(beat / 3.7);

      const peek = action === "pretend" ? pulse(t, 1.19, 1.47, 2.23, 2.63) : 0;

      return {
        ParamRest: 1,
        ParamBreath: .77 * slow,
        ParamTail: .08 * slow,
        ParamAngleZ: 16 + 1.8 * slow - 12 * peek,
        ParamAngleX: .53,
        ParamAngleY: .63 - .56 * peek,
        ParamHeadX: 9,
        ParamHeadY: 38 + 1.9 * slow - 17 * peek,
        ParamHeadScale: .94,
        ParamPlume: -.83 + .91 * peek,
        ParamWing: -14,
        ParamEyeLOpen: .06 * peek,
        ParamEyeROpen: peek,
        ParamEyeBallX: .92 * peek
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
