/** 蜜袋鼯的双掌捧杯、飞膜开合与攀高摘星。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import detail from "./detail";
import feed from "./feed";
import play from "./play";
import stride from "./stride";

/**
 * 飞膜只在滑翔时打开，低伏时耳尖和鼻尖轮流试探。
 * @param input 预览动作、物种年龄与路线。
 * @param time 单次动作经过的秒数。
 * @param local 耳尾、呼吸和视线对应的物种时钟。
 * @returns 送入本物种骨架的姿态参数。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const b = local % 7.7;

  const sniff = Math.sin(19 * local) * (.54 + .4 * Math.sin(3.2 * local));

  const breath = Math.sin(2.36 * local);

  const base = {
    ParamBreath: breath,
    ParamTail: .13 + (.57 - .09 * input.stage) * Math.sin(2.38 * local),
    ParamTailTip: .18 + .65 * Math.sin(2.38 * local - .96),
    ParamNose: sniff,
    ParamHeadY: -1.6 * breath,
    ParamEyeLOpen: 1 - pulse(b, 2.74, 2.9, 2.94, 3.16),
    ParamEyeROpen: 1 - pulse(b, 2.72, 2.88, 2.92, 3.13)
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
        ...play(time)
      };
    }
    case "feed": {
      return {
        ...base,
        ...feed(time)
      };
    }
    case "rest": {
      const peek = input.action === "pretend" ? pulse(time % 4.8, 1.26, 1.58, 2.78, 3.04) : 0;

      const roll = pulse(time % 9, 1.56, 3.06, 5.91, 7.22);

      return {
        ...base,
        ParamRest: 1,
        ParamRoll: roll,
        ParamHeadY: 1.4 * breath - 5 * peek,
        ParamHeadX: 6 * roll,
        ParamAngleZ: 7 + 7 * roll,
        ParamAngleY: .26,
        ParamTail: breath * .12,
        ParamTailTip: breath * .22,
        ParamNose: .18 * sniff,
        ParamEarL: .29 * roll + .38 * peek,
        ParamEarR: -.18 * roll,
        ParamEyeLOpen: .96 * peek,
        ParamEyeROpen: .07 * peek
      };
    }
    case "pet": {
      const rub = Math.sin(4.4 * time + .66);

      const lean = input.action === "nuzzle";

      return {
        ...base,
        ParamHeadX: (lean ? 11 : 7) * rub,
        ParamHeadY: 4 + 4 * Math.cos(4.4 * time),
        ParamAngleX: .49 * rub,
        ParamAngleY: -.22,
        ParamAngleZ: 11 * rub,
        ParamEarL: .44 - .32 * rub,
        ParamEarR: .36 + .39 * rub,
        ParamSmile: 1,
        ParamTail: .11 + .48 * Math.sin(4.4 * time - .79),
        ParamGroom: lean ? .32 + .3 * rub : 0
      };
    }
    case "stretch": {
      const spread = pulse(time % 3.66, .16, 1.21, 2.04, 3.34);

      return {
        ...base,
        ParamStretch: 1,
        ParamHeadY: 18 * spread,
        ParamHeadX: 7 * spread,
        ParamAngleX: .43,
        ParamAngleY: .28,
        ParamAngleZ: 4 + 5 * spread,
        ParamPitch: 7 + 10 * spread,
        ParamReach: spread,
        ParamStepFL: 23 * spread,
        ParamStepFR: 34 * spread,
        ParamEarL: .46 * spread,
        ParamEarR: .36 * spread,
        ParamTail: .3 + .58 * spread,
        ParamMouthOpenY: .72 * spread,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0
      };
    }
    default: {
      if (input.action && input.action !== "idle") {
        return detail(input, time, base);
      }

      const listen = pulse(b, .3, .58, 1.53, 2.06) - pulse(b, 3.28, 3.57, 4.29, 4.74);

      const turn = pulse(b, .57, 1.08, 1.75, 2.34) - pulse(b, 3.51, 4.02, 4.67, 5.19);

      const groom = pulse(b, 5.58, 6.14, 6.87, 7.49);

      return {
        ...base,
        ParamEyeBallX: listen,
        ParamAngleX: .59 * turn,
        ParamHeadY: base.ParamHeadY + 4 * groom,
        ParamHeadX: 3 * turn,
        ParamAngleY: .14 * breath + .22 * groom,
        ParamAngleZ: 5 * turn,
        ParamEyeLOpen: base.ParamEyeLOpen * (1 - groom),
        ParamEyeROpen: base.ParamEyeROpen * (1 - groom),
        ParamGroom: groom,
        ParamRub: Math.sin(14.2 * local),
        ParamEarL: .43 * listen,
        ParamEarR: -.31 * listen + .16 * breath
      };
    }
  }
}
