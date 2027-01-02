/** 狐狸的竖耳定位、尾尖反摆、扑叶和三次舔果。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import detail from "./detail";
import feed from "./feed";
import play from "./play";
import stride from "./stride";

/**
 * 狐狸听到动静先转耳后抬头，卧姿让长尾包住口鼻。
 * @param input 预览动作、物种年龄与路线。
 * @param time 单次动作经过的秒数。
 * @param local 耳尾、呼吸和视线对应的物种时钟。
 * @returns 送入本物种骨架的姿态参数。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const ear = pulse(local % 5.5, 1.58, 1.88, 2.04, 2.48);

  const breath = Math.sin(2.03 * local);

  const base = {
    ParamBreath: breath,
    ParamHeadY: -1.4 * breath,
    ParamSniff: .39 * Math.sin(local * 16),
    ParamTail: (.64 - .065 * input.stage) * Math.sin(2.34 * local),
    ParamTailTip: .69 * Math.sin(2.34 * local - .71),
    ParamEyeLOpen: 1 - pulse(local % 4.9, 3.3, 3.51, 3.58, 3.75),
    ParamEyeROpen: 1 - pulse(local % 4.9, 3.27, 3.49, 3.56, 3.74)
  };

  switch (input.pose) {
    case "run": {
      return {
        ...base,
        ...stride(input, time)
      };
    }
    case "feed": {
      return {
        ...base,
        ParamFeed: 1,
        ...feed(time)
      };
    }
    case "play": {
      return {
        ...base,
        ParamPlay: 1,
        ...play(time)
      };
    }
    case "pet": {
      const rub = Math.sin(time * 4.8 + .83);

      const soft = input.action === "nuzzle";

      return {
        ...base,
        ParamHeadX: (soft ? 14 : 8) * rub,
        ParamHeadY: (soft ? 1 : 5) + 4 * Math.cos(4.8 * time),
        ParamAngleX: .49 * rub,
        ParamAngleY: -.31,
        ParamAngleZ: 11 * rub,
        ParamEarL: .62 - .29 * rub,
        ParamEarR: .47 + .23 * rub,
        ParamTail: .83 * Math.sin(6 * time)
      };
    }
    case "rest": {
      const peek = input.action === "pretend" ? pulse(time % 4.6, 1.36, 1.69, 2.16, 2.55) : 0;

      const curl = pulse(time % 11, 1.76, 3.47, 7.14, 9.46);

      return {
        ...base,
        ParamRest: 1,
        ParamEyeLOpen: .07 * peek,
        ParamEyeROpen: .94 * peek,
        ParamHeadX: 6 * curl,
        ParamHeadY: 1.8 * breath + 3 * curl - 5 * peek,
        ParamAngleZ: 5 * curl,
        ParamEarL: .18 * ear - .42 * peek,
        ParamEarR: .08 * breath,
        ParamTailTip: .36 * breath + .31 * curl,
        ParamSniff: .18 * breath
      };
    }
    case "stretch": {
      const bow = .5 - .5 * Math.cos(2 * Math.PI * time / 3);

      return {
        ...base,
        ParamStretch: 1,
        ParamStepFR: 24 * bow,
        ParamStepFL: 24 * bow,
        ParamHeadY: 10 + 34 * bow,
        ParamPitch: 8 + 8 * bow,
        ParamAngleX: .58,
        ParamAngleY: .35,
        ParamMouthOpenY: bow,
        ParamEyeROpen: 0,
        ParamEyeLOpen: 0,
        ParamEarL: -.44 * bow,
        ParamEarR: -.38 * bow,
        ParamTailTip: .5 * breath - .45 * bow
      };
    }
    default: {
      if (input.action && input.action !== "idle") {
        return detail(input, time, base);
      }

      const glance = pulse(local % 7, .56, .84, 1.9, 2.36) - pulse(local % 7, 4.08, 4.37, 5.01, 5.42);

      const turn = pulse(local % 7, .78, 1.36, 2.21, 2.63) - pulse(local % 7, 4.3, 4.87, 5.14, 5.9);

      return {
        ...base,
        ParamAngleX: .74 * turn,
        ParamAngleZ: 5 * turn + 1.34 * base.ParamTail,
        ParamAngleY: .13 * breath,
        ParamHeadX: 4.6 * turn,
        ParamEyeBallX: glance,
        ParamEarL: .51 * ear,
        ParamEarR: -.24 * ear + .21 * glance
      };
    }
  }
}
