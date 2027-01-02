/** 豆豆的短步、捧食、跑轮和颊囊表情。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import feed from "./feed";
import play from "./play";
import stride from "./stride";
import display from "./display";

/**
 * 鼓腮随呼吸收放，手掌抬高时头部略微前倾。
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

  const breath = Math.sin(wave / 2.61);

  const sway = Math.sin(wave / 1.9);

  const shut = pulse(local % 4.8, 2.51, 2.62, 2.7, 2.88);

  const sniff = Math.sin(wave * 3.2) * (.55 + .38 * sway);

  const base = {
    ParamBreath: breath,
    ParamHeadY: -1.6 * breath,
    ParamEyeLOpen: 1 - shut,
    ParamEyeROpen: 1 - shut ** .9,
    ParamEarL: .19 * sway,
    ParamEarR: -.13 * breath,
    ParamPuff: (.38 - .04 * stage) * (1 + Math.cos(wave / 2)),
    ParamNose: sniff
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
        ...play(input, time)
      };
    }
    case "pet": {
      const rub = action === "nuzzle" ? Math.sin(5.72 * time) : 0;

      const press = Math.sin(3 * time) ** 2;

      return {
        ...base,
        ParamHeadX: 9 * rub,
        ParamHeadY: 7 * press,
        ParamAngleX: .48 * rub,
        ParamAngleY: -.33,
        ParamAngleZ: 9 * rub + 3 * press,
        ParamEarL: .52 * press,
        ParamEarR: .45 * press,
        ParamPuff: .53 + .32 * press
      };
    }
    case "rest": {
      const twitch = pulse(time % 5, 2.33, 2.48, 2.51, 2.89);

      const peek = action === "pretend" ? pulse(time % 3.6, 1, 1.21, 1.89, 2.2) : 0;

      const rest = Math.sin(time * 1.81);

      return {
        ParamRest: 1,
        ParamRoll: .58,
        ParamBreath: rest,
        ParamHeadY: 1.7 * rest - 4 * peek,
        ParamHeadX: 4 - 3 * peek,
        ParamAngleZ: 14 - 11 * peek,
        ParamEyeLOpen: 0,
        ParamEyeROpen: .93 * peek,
        ParamNose: .2 * sniff + .79 * twitch,
        ParamPuff: .61 + .11 * rest,
        ParamEarR: .45 * twitch
      };
    }
    case "stretch": {
      const reach = pulse(time % 3.23, .28, 1.04, 1.64, 2.7);

      return {
        ...base,
        ParamStretch: 1,
        ParamPitch: 3 + 6 * reach,
        ParamHeadX: 5 * reach,
        ParamHeadY: 11 * reach,
        ParamAngleX: .57,
        ParamAngleZ: 4 * reach,
        ParamStepFL: 23 * reach,
        ParamStepFR: 27 * reach,
        ParamLiftFL: 7 * Math.sin(Math.PI * reach),
        ParamLiftFR: 5 * Math.sin(Math.PI * reach),
        ParamMouthOpenY: .47 * reach,
        ParamEyeLOpen: 1 - reach,
        ParamEyeROpen: 1 - reach,
        ParamPuff: .32 * (1 - reach)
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

      const groom = pulse(t, 3.9, 4.55, 4.81, 5.41);

      const look = pulse(t, .81, 1.22, 1.84, 2.39) - pulse(t, 5.56, 5.97, 6.62, 7.19);

      return {
        ...base,
        ParamGroom: groom,
        ParamRub: .5 + .5 * Math.cos(wave * 2.5),
        ParamHeadX: 4 * look,
        ParamHeadY: base.ParamHeadY + 4 * groom,
        ParamAngleX: .56 * look,
        ParamAngleY: .16 * breath + .31 * groom,
        ParamAngleZ: 6 * look + 2 * sway,
        ParamEyeBallX: look,
        ParamEyeBallY: .72 * groom,
        ParamEyeLOpen: (1 - shut) * (1 - groom),
        ParamEyeROpen: (1 - shut) * (1 - groom)
      };
    }
  }
}
