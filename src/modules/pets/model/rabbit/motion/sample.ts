/** 糯米的双耳、鼻尖、前爪和后腿有各自的运动节拍。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import feed from "./feed";
import play from "./play";
import stride from "./stride";
import display from "./display";

/**
 * 在自然嗅探上叠加眼睑、耳廓与口鼻的主动动作。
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

  const breath = Math.sin(wave / 2.83);

  const sway = Math.sin(wave / 2.1);

  const blink = pulse(local % 4.25, 3.64, 3.77, 3.84, 3.98);

  const nose = Math.sin(wave * 3.55) * (.58 + .42 * Math.sin(wave / 2));

  const base = {
    ParamBreath: breath,
    ParamHeadY: -1.9 * breath,
    ParamEyeLOpen: 1 - blink,
    ParamEyeROpen: 1 - blink ** .88,
    ParamTail: .58 * sway,
    ParamNose: nose,
    ParamEarL: .17 * sway,
    ParamEarR: -.12 * breath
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
        ...play(stage, time)
      };
    }
    case "rest": {
      const peek = action === "pretend" ? pulse(time % 4.4, 1.16, 1.49, 2.11, 2.49) : 0;

      const side = pulse(time % 11.4, 1.82, 3.68, 7.61, 10.1);

      const slow = Math.sin(local * 1.56);

      return {
        ParamRest: 1,
        ParamRoll: side,
        ParamBreath: slow,
        ParamEyeLOpen: .92 * peek,
        ParamEyeROpen: 0,
        ParamHeadY: 1.9 * slow - 6 * peek,
        ParamHeadX: 7 * side,
        ParamAngleZ: 7 + 10 * side - 6 * peek,
        ParamAngleY: .29,
        ParamEarL: .23 * side - .7 * peek,
        ParamEarR: -.18 * side,
        ParamTail: .21 * slow,
        ParamNose: (.21 + .54 * peek) * nose
      };
    }
    case "stretch": {
      const t = time % 3.68;

      const left = pulse(t, .11, .65, 2.6, 3.05);

      const right = pulse(t, .61, 1.06, 2.17, 2.62);

      const reach = pulse(t, .57, 1.45, 1.89, 2.92);

      return {
        ...base,
        ParamStretch: 1,
        ParamStepFL: 36 * left,
        ParamStepFR: 32 * right,
        ParamLiftFL: 9 * Math.sin(Math.PI * left),
        ParamLiftFR: 8 * Math.sin(Math.PI * right),
        ParamHeadX: 7 * reach,
        ParamHeadY: 13 * reach,
        ParamPitch: 9 + 9 * reach,
        ParamAngleX: .55,
        ParamAngleY: .37,
        ParamAngleZ: 3 + 5 * reach,
        ParamMouthOpenY: .5 * reach,
        ParamEyeLOpen: 1 - reach,
        ParamEyeROpen: 1 - reach,
        ParamEarL: .19 * reach,
        ParamEarR: .31 * reach,
        ParamTail: .39 + reach * .44
      };
    }
    case "pet": {
      const rub = action === "nuzzle" ? Math.sin(3.3 * time) : 0;

      const press = pulse(time % 2, .03, .44, .61, 1.22);

      return {
        ...base,
        ParamHeadX: 11 * rub,
        ParamHeadY: 7 * press,
        ParamAngleZ: 12 * rub + 5 * press,
        ParamAngleY: -.32,
        ParamAngleX: .51 * rub,
        ParamEarL: .41 * press - .32 * rub,
        ParamEarR: .53 * press + .23 * rub,
        ParamPuff: .24,
        ParamSmile: 1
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

      const groom = pulse(t, 3.93, 4.6, 4.74, 5.32);

      const eyes = pulse(t, 1.14, 1.39, 2.61, 2.92) - .8 * pulse(t, 5.6, 5.9, 6.45, 6.84);

      const look = pulse(t, 1.3, 1.89, 2.8, 3.3) - .76 * pulse(t, 5.8, 6.24, 6.51, 7.09);

      return {
        ...base,
        ParamGroom: groom,
        ParamRub: .5 + .5 * Math.cos(wave * 2.7),
        ParamHeadY: base.ParamHeadY + 4 * groom,
        ParamHeadX: 3 * look,
        ParamAngleX: .64 * look,
        ParamAngleY: .12 * breath + .3 * groom,
        ParamEyeBallX: eyes,
        ParamEyeBallY: .6 * groom,
        ParamEyeLOpen: (1 - blink) * (1 - groom),
        ParamEyeROpen: (1 - blink) * (1 - groom),
        ParamAngleZ: 4 * look + 1.8 * sway,
        ParamEarL: (.71 - .1 * stage) * pulse(t, 2.26, 2.42, 2.47, 2.84) + .13 * sway,
        ParamEarR: .33 * look - .16 * breath,
        ParamPuff: .09 * nose
      };
    }
  }
}
