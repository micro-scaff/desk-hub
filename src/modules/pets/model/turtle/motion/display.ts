/** 小龟四足轮流支撑甲壳，探头、缩回与玩闹各自控制颈部伸缩。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import ease from "../../../utils/math/ease";
import pulse from "../../../utils/math/pulse";

/**
 * 将动作分为预备、发力、停留和回落，眼神与重心先于末端移动。
 * @param input 当前试播动作与成长阶段。
 * @param time 动作内时间，单位为秒。
 * @returns 要覆盖在基础呼吸上的局部关节值。
 */
export default function display(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const t = time % 4.84;

  const reach = pulse(t, .37, 1.36, 2.4, 3.97);

  const peek = pulse(t, .18, .56, 2.72, 3.58);

  const sway = Math.sin(3.22 * time);

  switch (action) {
    case "look":
    case "turn":
    case "idle":
    case undefined: {
      const side = action === "turn" ? -1 : 1;

      const alert = !action || action === "idle" ? .48 : 1;

      const turn = side * alert * reach;

      return {
        ParamAngleX: turn * .9,
        ParamEyeBallX: side * peek * alert,
        ParamEyeBallY: -.26 * peek,
        ParamHeadX: 12 * turn,
        ParamAngleZ: 11 * turn + 1.7 * sway,
        ParamPitch: -3 * turn,
        ParamTail: -.63 * turn
      };
    }
    case "tail": {
      return {
        ParamTail: Math.sin((4.4 - .35 * stage) * time),
        ParamPitch: 2.7 * sway,
        ParamHeadX: -6 * sway,
        ParamAngleZ: -3.8 * sway
      };
    }
    case "sit":
    case "rise": {
      const hide = action === "sit" ? ease((time - .14) / 1.46) : 1 - ease(time / 1.21);

      return {
        ParamRest: .51 * hide,
        ParamHeadX: -11 * hide,
        ParamHeadY: 35 * hide + 1.2 * sway,
        ParamHeadScale: 1 - .21 * hide,
        ParamAngleZ: 4 * hide,
        ParamTail: -.42 * hide
      };
    }
    case "meow": {
      return {
        ParamReach: .68 * reach,
        ParamHeadX: 13 * reach,
        ParamHeadY: -14 * reach,
        ParamAngleX: .72 * peek,
        ParamEyeBallX: .92 * peek,
        ParamAngleY: -.4 * peek,
        ParamPitch: -3 * reach
      };
    }
    case "lick":
    case "yawn": {
      const yawn = action === "yawn";

      const bite = yawn ? reach : (.62 + .37 * Math.sin(9.6 * time)) * peek;

      return {
        ParamHeadY: (yawn ? -13 : 8) * bite,
        ParamHeadX: 7 * bite,
        ParamMouthOpenY: bite,
        ParamAngleY: (yawn ? -.71 : .38) * bite,
        ParamEyeLOpen: 1 - bite,
        ParamEyeROpen: 1 - bite,
        ParamSmile: yawn ? 0 : peek
      };
    }
    case "carry":
    case "struggle": {
      const effort = action === "struggle" ? 1 : .17;

      const swing = effort * Math.sin(9.74 * time);

      const kick = effort * Math.sin(9.74 * time - .8);

      return {
        ParamJump: -21 + 2 * sway,
        ParamPitch: 5 * swing,
        ParamAngleZ: -8 * swing,
        ParamHeadX: -9 + 7 * swing,
        ParamHeadY: 14 + 6 * kick,
        ParamStepFL: 9 * swing,
        ParamStepFR: -9 * swing,
        ParamStepHL: -8 * kick,
        ParamStepHR: 8 * kick,
        ParamLiftFL: 6 + 5 * kick,
        ParamLiftFR: 6 - 5 * kick,
        ParamLiftHL: 5 - 4 * swing,
        ParamLiftHR: 5 + 4 * swing
      };
    }
    case "wash":
    case "scratch": {
      const wipe = action === "wash";

      const brush = Math.sin(time * (wipe ? 5 : 12)) * reach;

      return {
        ParamHeadX: (-14 + 3 * sway) * reach,
        ParamHeadY: 35 * reach + 3 * brush,
        ParamAngleZ: -14 * reach + 4 * brush,
        ParamAngleX: -.57 * peek,
        ParamAngleY: .55 * peek,
        ParamStepFL: (wipe ? 12 : -8) * reach + 3 * brush,
        ParamLiftFL: (wipe ? 32 : 24) * reach + 4 * brush,
        ParamPitch: 3 * reach,
        ParamEyeLOpen: 1 - peek,
        ParamEyeROpen: 1 - peek
      };
    }
    case "roll": {
      return {
        ParamPitch: 9 * sway * reach,
        ParamHeadY: 18 * reach + 6 * sway * reach,
        ParamAngleZ: -12 * sway * reach,
        ParamRest: .29 * reach,
        ParamTail: -.82 * sway
      };
    }
    case "cuddle": {
      return {
        ParamHeadX: 8 * sway,
        ParamHeadY: 11 * reach,
        ParamAngleZ: 12 * sway,
        ParamEyeLOpen: 1 - .9 * reach,
        ParamEyeROpen: 1 - .9 * reach,
        ParamSmile: 1,
        ParamMouthOpenY: .45 * reach
      };
    }
    default: {
      return {};
    }
  }
}
