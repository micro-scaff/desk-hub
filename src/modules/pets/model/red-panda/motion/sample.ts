/** 小熊猫的环尾缓摆、举掌、咬竹与抱布偶。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import detail from "./detail";
import feed from "./feed";
import play from "./play";
import stride from "./stride";

/**
 * 小熊猫收拢前掌时让环尾留在身下，举掌时双臂向外展开。
 * @param input 预览动作、物种年龄与路线。
 * @param time 单次动作经过的秒数。
 * @param local 耳尾、呼吸和视线对应的物种时钟。
 * @returns 送入本物种骨架的姿态参数。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const breath = Math.sin(local * 2.14);

  const swing = Math.sin(2.49 * local);

  const base = {
    ParamBreath: breath,
    ParamHeadY: -1.4 * breath,
    ParamSniff: .39 * Math.sin(local * 16),
    ParamTail: .58 * swing,
    ParamTailTip: (.75 - input.stage * .07) * Math.sin(2.49 * local - .54),
    ParamEyeLOpen: 1 - pulse(local % 4.25, 3.56, 3.74, 3.84, 4.11),
    ParamEyeROpen: 1 - pulse(local % 4.25, 3.53, 3.72, 3.82, 4.09)
  };

  switch (input.pose) {
    case "run": {
      return {
        ...base,
        ...stride(input, time)
      };
    }
    case "play": {
      return {
        ...base,
        ParamPlay: 1,
        ...play(time)
      };
    }
    case "feed": {
      return {
        ...base,
        ParamFeed: 1,
        ...feed(time)
      };
    }
    case "rest": {
      const peek = input.action === "pretend" ? pulse(time % 4.8, 1.16, 1.68, 2.43, 3.08) : 0;

      const turn = Math.sin(1.14 * time);

      return {
        ...base,
        ParamRest: 1,
        ParamEyeLOpen: .74 * peek,
        ParamEyeROpen: .12 * peek,
        ParamHeadX: 4 * turn,
        ParamHeadY: 1.5 * breath + 2 * Math.abs(turn) - 2 * peek,
        ParamAngleZ: 3 * turn,
        ParamEarL: .31 * peek,
        ParamEarR: .11 * breath,
        ParamTailTip: .29 * breath + .4 * turn,
        ParamSniff: .25 * breath
      };
    }
    case "stretch": {
      const bow = pulse(time % 3.73, .16, 1.33, 2.16, 3.62);

      return {
        ...base,
        ParamStretch: 1,
        ParamStepFR: 24 * bow,
        ParamStepFL: 21 * bow,
        ParamHeadY: 10 + 33 * bow,
        ParamPitch: 8 + 7 * bow,
        ParamAngleX: .58,
        ParamAngleY: .35,
        ParamMouthOpenY: bow,
        ParamEyeROpen: 0,
        ParamEyeLOpen: 0,
        ParamEarL: -.44 * bow,
        ParamEarR: -.38 * bow
      };
    }
    case "pet": {
      const rub = Math.sin(time * 4.25 + .4);

      const cheek = input.action === "nuzzle";

      return {
        ...base,
        ParamHeadX: (cheek ? 11 : 7) * rub,
        ParamHeadY: 4 + 4 * Math.cos(4.25 * time),
        ParamAngleX: .4 * rub,
        ParamAngleY: -.19,
        ParamAngleZ: 8 * rub,
        ParamEarL: .46 - .21 * rub,
        ParamEarR: .42 + .27 * rub,
        ParamRaise: cheek ? .29 + .19 * rub : 0
      };
    }
    default: {
      if (input.action && input.action !== "idle") {
        return detail(input, time, base);
      }

      const raise = Math.max(0, 1 - ((local % 8 - 4.4) / .94) ** 4) ** 2;

      const glance = pulse(local % 8, 1.3, 1.67, 2.24, 2.8) - pulse(local % 8, 5.6, 5.94, 6.51, 6.87);

      const turn = pulse(local % 8, 1.52, 2, 2.39, 3.16) - pulse(local % 8, 5.93, 6.32, 6.65, 7.22);

      return {
        ...base,
        ParamRaise: raise,
        ParamAngleX: .61 * turn,
        ParamAngleZ: 4 * turn + swing * 1.7,
        ParamAngleY: .12 * breath,
        ParamHeadX: 2 * turn,
        ParamHeadY: base.ParamHeadY - 3 * raise,
        ParamEyeBallX: glance,
        ParamEarL: .07 * swing,
        ParamEarR: -.13 * breath + .11 * turn,
        ParamSmile: raise,
        ParamMouthOpenY: .72 * raise
      };
    }
  }
}
