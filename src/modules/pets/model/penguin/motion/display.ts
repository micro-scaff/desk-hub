/** 企鹅以双鳍调节重心，低头擦喙时内收一侧鳍，另一侧向外展开。 */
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

  const t = time % 4.43;

  const focus = pulse(t, .19, .53, 2.29, 2.83);

  const lean = pulse(t, .33, 1.12, 2.5, 3.66);

  const sway = Math.sin(3.56 * time);

  switch (action) {
    case "look":
    case "turn":
    case "idle":
    case undefined: {
      const side = action === "turn" ? -1 : (action === "look" ? 1 : .54);

      const turn = side * lean;

      return {
        ParamAngleX: .87 * turn,
        ParamAngleZ: 11 * turn,
        ParamHeadX: 11 * turn,
        ParamPitch: 3 * turn,
        ParamEyeBallX: side * focus,
        ParamEyeBallY: -.33 * focus,
        ParamWing: 7 + 3 * sway,
        ParamFan: -14 * turn,
        ParamShift: 4 * turn
      };
    }
    case "tail": {
      return {
        ParamShift: 4 * sway,
        ParamTail: Math.sin(7.12 * time),
        ParamPitch: 5 * sway,
        ParamFan: -14 * sway,
        ParamWing: 12,
        ParamHeadX: -6 * sway
      };
    }
    case "sit":
    case "rise": {
      const rest = action === "sit" ? ease(time / 1.14) : 1 - ease((time - .12) / 1.09);

      const brace = Math.sin(Math.PI * rest);

      return {
        ParamRest: rest,
        ParamHeadY: 14 * rest + 6 * brace,
        ParamHeadX: 7 * brace,
        ParamPitch: 6 * brace,
        ParamWing: -19 * rest + 28 * brace
      };
    }
    case "meow":
    case "yawn": {
      const sing = action === "meow";

      const open = sing ? (.67 + .32 * Math.sin(7.95 * time)) * lean : lean;

      return {
        ParamHeadY: -8 * lean,
        ParamAngleY: -.72 * lean,
        ParamAngleZ: (sing ? 12 : -6) * lean,
        ParamWing: (sing ? 27 : 16) * open,
        ParamMouthOpenY: open,
        ParamEyeLOpen: 1 - (sing ? .32 : 1) * focus,
        ParamEyeROpen: 1 - (sing ? .32 : 1) * focus
      };
    }
    case "carry":
    case "struggle": {
      const kick = action === "struggle" ? 1 : .14;

      const swim = Math.sin(9.5 * time) * kick;

      const wing = Math.sin(9.5 * time - .78) * kick;

      return {
        ParamJump: -12 - 2 * sway,
        ParamHeadX: -4 * swim,
        ParamHeadY: 7 + 3 * sway + 2 * wing,
        ParamAngleZ: 7 * sway - 6 * wing,
        ParamStepL: 7 * swim,
        ParamStepR: -7 * swim,
        ParamLiftL: 6 + 5 * wing,
        ParamLiftR: 6 - 5 * wing,
        ParamWing: 16 + 6 * swim,
        ParamFan: (24 - 2 * stage) * wing
      };
    }
    case "lick":
    case "wash":
    case "scratch": {
      const side = action === "scratch" ? -1 : 1;

      const wipe = action === "wash";

      const brush = Math.sin(time * (wipe ? 7.4 : 4.9)) * lean;

      return {
        ParamAngleX: .92 * side * focus,
        ParamAngleY: .87 * lean,
        ParamAngleZ: -17 * side * lean + 5 * brush,
        ParamHeadX: (wipe ? 12 : 25) * side * lean,
        ParamHeadY: 49 * lean + 4 * brush,
        ParamWing: -12 * lean,
        ParamFan: -25 * side * lean,
        ParamEyeLOpen: 1 - focus,
        ParamEyeROpen: 1 - focus,
        ParamMouthOpenY: .41 * lean + .34 * brush
      };
    }
    case "roll": {
      return {
        ParamRest: .76 * lean,
        ParamShift: -8 * lean,
        ParamHeadY: 17 * lean,
        ParamHeadX: -19 * lean,
        ParamAngleZ: -23 * lean,
        ParamPitch: -8 * lean,
        ParamFan: 21 * lean,
        ParamWing: 11 * lean
      };
    }
    case "cuddle": {
      return {
        ParamWing: -31 * lean,
        ParamFan: 6 * sway,
        ParamHeadY: 12 * lean,
        ParamAngleZ: 11 * sway,
        ParamEyeLOpen: 1 - .94 * lean,
        ParamEyeROpen: 1 - .94 * lean,
        ParamSmile: 1,
        ParamMouthOpenY: .48 * lean
      };
    }
    default: {
      return {};
    }
  }
}
