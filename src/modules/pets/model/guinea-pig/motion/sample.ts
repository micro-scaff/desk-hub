/** 芋圆的横向嚼叶、低伏、跳花和摸头回应。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import feed from "./feed";
import play from "./play";
import stride from "./stride";
import display from "./display";

/**
 * 低伏时贴近地面，呼吸时耳缘和鼻尖有不同延迟。
 * @param input 角色、成长阶段和动作意图。
 * @param time 动作时钟，单位为秒。
 * @param local 经过物种节奏校正的呼吸时钟。
 * @returns 当前姿势控制的关节值。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const wave = 2 * Math.PI * local;

  const breath = Math.sin(wave / 2.93);

  const sniff = Math.sin(2.81 * wave) * (.68 + .31 * breath);

  const sway = Math.sin(.51 * wave);

  const blink = pulse(local % 5.1, 2.16, 2.27, 2.41, 2.65);

  const base = {
    ParamBreath: breath,
    ParamHeadY: -1.4 * breath,
    ParamNose: sniff,
    ParamEarL: .18 * sway,
    ParamEarR: -.23 * breath,
    ParamEyeLOpen: 1 - blink,
    ParamEyeROpen: 1 - blink ** .89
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
        ...feed(time, stage)
      };
    }
    case "play": {
      return {
        ...base,
        ...play(time)
      };
    }
    case "pet": {
      const press = pulse(time % 1.91, .13, .58, .81, 1.49);

      const rub = action === "nuzzle" ? Math.sin(time * 4.4) : 0;

      return {
        ...base,
        ParamHeadY: 6 * press,
        ParamHeadX: 8 * rub,
        ParamAngleZ: -5 * press + 11 * rub,
        ParamAngleX: .38 * rub,
        ParamEarL: .47 * press,
        ParamEarR: .58 * press - .24 * rub,
        ParamPuff: .38 + .28 * press,
        ParamMouthOpenY: .14 * press
      };
    }
    case "rest": {
      const weight = pulse(time % 11, 1.43, 3.41, 7.73, 9.85);

      const peek = action === "pretend" ? pulse(time % 4, 1.55, 1.89, 2.4, 2.75) : 0;

      const sleep = Math.sin(local * 1.59);

      return {
        ParamRest: 1,
        ParamRoll: -.62 * weight,
        ParamBreath: sleep,
        ParamHeadX: -5 * weight,
        ParamHeadY: 1.7 * sleep - 6 * peek,
        ParamAngleZ: -6 - 7 * weight + 6 * peek,
        ParamEarL: .43 * peek,
        ParamEyeLOpen: .93 * peek,
        ParamEyeROpen: 0,
        ParamNose: .21 * sniff
      };
    }
    case "stretch": {
      const t = time % 3.71;

      const length = pulse(t, .08, .83, 2.22, 2.96);

      const arch = pulse(t, .36, 1.19, 2.11, 3.42);

      return {
        ...base,
        ParamStretch: 1,
        ParamPitch: 3 + 6 * arch,
        ParamHeadX: 7 * arch,
        ParamHeadY: 14 * arch,
        ParamAngleX: .57,
        ParamAngleZ: 5 * arch,
        ParamStepFL: 28 * length,
        ParamStepFR: 22 * length,
        ParamLiftFL: 5 * Math.sin(Math.PI * length),
        ParamLiftFR: 6 * Math.sin(Math.PI * length),
        ParamEyeLOpen: 1 - arch,
        ParamEyeROpen: 1 - arch,
        ParamEarL: .51 * arch
      };
    }
    default: {
      if (action && action !== "idle") {
        return {
          ...base,
          ...display(input, time)
        };
      }

      const t = local % 9;

      const groom = pulse(t, 3.89, 4.62, 4.85, 5.54);

      const peer = pulse(t, 1.32, 1.86, 2.45, 3.17) - .68 * pulse(t, 6.23, 6.7, 7.13, 7.92);

      return {
        ...base,
        ParamGroom: groom,
        ParamRub: .5 + .5 * Math.cos(wave * 2.4),
        ParamAngleZ: 4.8 * peer + 1.6 * sway,
        ParamAngleX: .55 * peer,
        ParamAngleY: .34 * groom,
        ParamEyeBallX: peer,
        ParamEyeBallY: .56 * groom,
        ParamEyeLOpen: (1 - blink) * (1 - groom),
        ParamEyeROpen: (1 - blink) * (1 - groom),
        ParamHeadY: base.ParamHeadY + 5 * groom,
        ParamHeadX: (4 - .47 * stage) * peer,
        ParamPuff: .19 * sniff
      };
    }
  }
}
