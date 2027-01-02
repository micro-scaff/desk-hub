/** 栗子的嗅闻、啃食、抱团和探鼻拱栗子。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import stride from "./stride";
import display from "./display";

/**
 * 呼吸牵动背刺，闻到气味时鼻尖拍动快于耳廓。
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

  const breath = Math.sin(wave / 2.1);

  const sniff = Math.sin(wave * 3.1) * (.68 + .32 * breath);

  const blink = pulse(local % 4.32, 3.04, 3.15, 3.22, 3.47);

  const base = {
    ParamBreath: breath,
    ParamBob: 1.5 * breath,
    ParamSniff: sniff,
    ParamEyeLOpen: 1 - blink,
    ParamEyeROpen: 1 - blink,
    ParamEarL: .22 * Math.sin(wave * .76),
    ParamEarR: .23 * Math.sin(wave * .76 + .52)
  };

  switch (input.pose) {
    case "run": {
      return {
        ...base,
        ...stride(input, time)
      };
    }
    case "feed": {
      const cycle = time % 3.2;

      const lift = pulse(cycle, 1.8, 2.3, 2.7, 3.2);

      const chew = (1 - lift) * Math.cos(cycle * Math.PI * 2.5) ** 2;

      return {
        ...base,
        ParamFeed: 1,
        ParamAngleZ: -4 * chew,
        ParamHeadY: 20 - 23 * lift + 4 * chew,
        ParamMouthOpenY: chew,
        ParamEyeBallY: .7,
        ParamLower: lift,
        ParamEyeLOpen: 1 - lift,
        ParamEyeROpen: 1 - lift,
        ParamEarR: (.37 - .1 * stage) * chew
      };
    }
    case "play": {
      const angle = time * Math.PI * 2;

      const reach = Math.max(0, Math.cos(angle)) ** 2;

      return {
        ...base,
        ParamPlay: 1,
        ParamAngleX: .76,
        ParamHeadX: 28 + 10 * reach,
        ParamEyeBallX: .87,
        ParamEyeBallY: .63,
        ParamHeadY: 22 + 14 * reach,
        ParamAngleZ: 5 * reach,
        ParamBallX: 1 - reach,
        ParamBallY: Math.sin(angle) ** 2 * (1 - reach),
        ParamPressureFR: .82 * reach,
        ParamEarL: -.38 * reach,
        ParamEarR: .21 * Math.sin(angle - .46)
      };
    }
    case "pet": {
      const press = pulse(time % 1.87, .09, .53, .74, 1.27);

      const rub = action === "nuzzle" ? Math.sin(time * 4.68) : 0;

      return {
        ...base,
        ParamHeadX: 11 * rub,
        ParamHeadY: 7 * press - 5 * rub,
        ParamAngleZ: 10 * rub + 3 * press,
        ParamEarL: -.62 * press,
        ParamEarR: .62 * press,
        ParamSniff: .4 * sniff
      };
    }
    case "rest": {
      const peek = action === "pretend" ? pulse(time % 4.32, 1.25, 1.81, 2.46, 3.11) : 0;

      return {
        ...base,
        ParamRest: 1,
        ParamCurl: (.89 + .08 * breath) * (1 - .09 * peek),
        ParamHeadY: 26 + 3 * breath - 16 * peek,
        ParamAngleZ: -15 + 13 * peek,
        ParamEyeLOpen: .91 * peek,
        ParamEyeROpen: 0,
        ParamSniff: (.21 + .59 * peek) * sniff
      };
    }
    case "stretch": {
      const reach = pulse(time % 3.42, .13, 1.24, 1.71, 3.1);

      return {
        ...base,
        ParamStretch: 1,
        ParamReach: reach,
        ParamHeadY: 13 + 17 * reach,
        ParamPitch: 6 * reach,
        ParamAngleX: .65,
        ParamEyeLOpen: 1 - reach,
        ParamEyeROpen: 1 - reach,
        ParamSniff: sniff * (1 - reach)
      };
    }
    default: {
      if (action && action !== "idle") {
        return {
          ...base,
          ...display(input, time)
        };
      }

      const t = local % 7.61;

      const peer = pulse(t, .71, 1.41, 2.21, 2.7);

      const eyes = pulse(t, .42, .71, 1.92, 2.41) - pulse(t, 4.11, 4.39, 4.81, 5.56);

      return {
        ...base,
        ParamEyeBallX: eyes,
        ParamAngleX: .55 * eyes,
        ParamHeadY: 2 * breath - (7 - stage) * peer,
        ParamAngleZ: 4 * Math.sin(wave * .23),
        ParamHeadX: 4 * eyes,
        ParamSniff: sniff * (.5 + .5 * peer)
      };
    }
  }
}
