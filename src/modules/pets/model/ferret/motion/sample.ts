/** 雪貂的短距探嗅、纸袋嬉戏和屈伸节律。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import detail from "./detail";
import feed from "./feed";
import play from "./play";
import stride from "./stride";

/**
 * 脊柱把后足蹬力传至肩带，气味引导鼻尖和头部先后转向。
 * @param input 预览动作、物种年龄与路线。
 * @param time 单次动作经过的秒数。
 * @param local 耳尾、呼吸和视线对应的物种时钟。
 * @returns 送入本物种骨架的姿态参数。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const b = local % 8;

  const sniff = pulse(b, 3.5, 4.25, 4.65, 5.54);

  const breath = Math.sin(local * 2.14);

  const base = {
    ParamBreath: breath,
    ParamHeadY: -1.4 * breath,
    ParamSniff: Math.sin(local * 16),
    ParamTail: (.6 - .06 * input.stage) * Math.sin(2.61 * local),
    ParamTailTip: .69 * Math.sin(2.61 * local - .57),
    ParamEyeLOpen: 1 - pulse(b, 1.34, 1.45, 1.53, 1.71),
    ParamEyeROpen: 1 - pulse(b, 1.31, 1.42, 1.5, 1.68)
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
    case "stretch": {
      const bow = pulse(time % 3.45, .08, 1.27, 1.94, 3.18);

      return {
        ...base,
        ParamStretch: 1,
        ParamStepFR: 24 * bow,
        ParamStepFL: 19 * bow,
        ParamHeadY: 10 + 34 * bow,
        ParamArch: 1 - bow,
        ParamPitch: 8 + 8 * bow,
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
      const nuzzle = input.action === "nuzzle";

      const rub = Math.sin(time * (nuzzle ? 4.65 : 5.6) + .7);

      return {
        ...base,
        ParamHeadX: (nuzzle ? 14 : 9) * rub,
        ParamHeadY: 4 + 4 * Math.cos(5.6 * time),
        ParamAngleX: .45 * rub,
        ParamAngleY: -.29,
        ParamAngleZ: 10 * rub,
        ParamEarL: .64 - .21 * rub,
        ParamEarR: .55 + .27 * rub,
        ParamArch: nuzzle ? .46 + .2 * rub : 0
      };
    }
    case "rest": {
      const peek = input.action === "pretend" ? pulse(time % 3.7, .9, 1.16, 2.17, 2.48) : 0;

      const roll = Math.sin(1.38 * time);

      return {
        ...base,
        ParamRest: 1,
        ParamEyeLOpen: peek,
        ParamEyeROpen: .14 * peek,
        ParamHeadX: 7 * roll,
        ParamHeadY: 2 * breath + 4 * Math.abs(roll) - 8 * peek,
        ParamAngleZ: 6 * roll,
        ParamEarL: .17 * roll + .44 * peek,
        ParamEarR: .11 * breath,
        ParamTailTip: .5 * breath + .4 * roll,
        ParamSniff: .25 * breath
      };
    }
    default: {
      if (input.action && input.action !== "idle") {
        return detail(input, time, base);
      }

      const glance = pulse(b, .12, .41, 1.24, 1.69) - pulse(b, 2.31, 2.58, 3.3, 3.69);

      const follow = pulse(b, .32, .74, 1.43, 1.85) - pulse(b, 2.57, 2.97, 3.35, 3.8);

      return {
        ...base,
        ParamAngleX: .61 * follow,
        ParamAngleZ: 4 * follow + 1.7 * base.ParamTail,
        ParamAngleY: .12 * breath + .41 * sniff,
        ParamHeadX: 3 * follow,
        ParamHeadY: base.ParamHeadY + (17 - 2 * input.stage) * sniff,
        ParamEyeBallX: glance,
        ParamEyeBallY: .56 * sniff,
        ParamEarR: -.13 * breath + .11 * glance
      };
    }
  }
}
