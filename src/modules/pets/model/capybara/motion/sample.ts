/** 柚子的慢嚼、泡澡、大幅度伸展与伏卧。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import stride from "./stride";
import display from "./display";

/**
 * 进食时叶片随口鼻转动，泡澡时头顶的柚子跟着头颈升降。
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

  const breath = Math.sin(wave / 3.5);

  const blink = pulse(local % 5.5, 2.7, 2.93, 3.21, 3.64);

  const base = {
    ParamBreath: breath,
    ParamBob: 1.5 * breath,
    ParamSniff: Math.sin(wave * 1.24) * (.68 + .32 * breath),
    ParamEyeLOpen: 1 - blink,
    ParamEyeROpen: 1 - blink ** .92,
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
      const t = time % 3.2;

      const swallow = pulse(t, 1.8, 2.3, 2.7, 3.2);

      const bite = (1 - swallow) * Math.cos(t * Math.PI * 1.25) ** 2;

      return {
        ...base,
        ParamFeed: 1,
        ParamAngleZ: 4 * breath,
        ParamHeadY: 20 - 23 * swallow - 4 * bite,
        ParamMouthOpenY: bite,
        ParamEyeBallY: .7,
        ParamLower: swallow,
        ParamPull: Math.min(1, t / 2.2) * (1 - swallow),
        ParamEyeLOpen: 1 - swallow,
        ParamEyeROpen: 1 - swallow
      };
    }
    case "play": {
      const relax = pulse(time % 5.3, .48, 1.64, 2.25, 3.64);

      return {
        ...base,
        ParamPlay: 1,
        ParamSteam: time,
        ParamHeadY: 7 + 3 * breath + (4 - stage) * relax,
        ParamAngleZ: 4 * breath,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0,
        ParamEarR: -.32 * relax
      };
    }
    case "pet": {
      const rub = action === "nuzzle" ? Math.sin(time * 3.27) : 0;

      const press = pulse(time % 2.43, .16, .76, 1.03, 1.81);

      return {
        ...base,
        ParamAngleZ: 7 * rub + 3 * press,
        ParamHeadX: 9 * rub,
        ParamHeadY: 4 * breath + 8 * press,
        ParamEarL: -.62 * press,
        ParamEarR: .62 * press
      };
    }
    case "rest": {
      const peek = action === "pretend" ? pulse(time % 5.3, 1.71, 2.24, 2.82, 3.51) : 0;

      return {
        ...base,
        ParamRest: 1,
        ParamHeadY: 47 + 3 * breath - 11 * peek,
        ParamEyeLOpen: 0,
        ParamEyeROpen: .78 * peek,
        ParamAngleZ: -8 + 9 * peek
      };
    }
    case "stretch": {
      const reach = pulse(time % 4.31, .3, 1.24, 2.02, 3.61);

      return {
        ...base,
        ParamStretch: stage === 2 ? .94 : 1,
        ParamReach: reach,
        ParamHeadY: 13 + 17 * reach,
        ParamPitch: 6 * reach,
        ParamAngleX: .65,
        ParamEyeLOpen: 1 - reach,
        ParamEyeROpen: 1 - reach
      };
    }
    default: {
      if (action && action !== "idle") {
        return {
          ...base,
          ...display(input, time)
        };
      }

      const t = local % 10;

      const look = pulse(t, 1.41, 2.04, 2.81, 3.96) - .64 * pulse(t, 5.28, 5.83, 6.92, 7.34);

      const nod = pulse(t, 7.45, 8.05, 8.55, 9.72);

      return {
        ...base,
        ParamEyeBallX: look,
        ParamAngleX: .55 * look,
        ParamHeadY: 2 * breath + (9 - stage) * nod,
        ParamHeadX: 4 * look,
        ParamAngleZ: 2 * Math.sin(wave * .23) + 3 * nod
      };
    }
  }
}
