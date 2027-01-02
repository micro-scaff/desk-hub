/** 龙猫的悬挂、梳洗和亲昵动作。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";

/**
 * 悬空时以尾尖平衡躯干，挣扎时后腿加大蹬伸。
 * @param input 角色和试播动作。
 * @param time 连续的动作时钟，单位为秒。
 * @param t 动作循环内的时间，单位为秒。
 * @returns 交互时的关节修正量。
 */
export default function interaction(input: IAvatarProps, time: number, t: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const spring = 1.09 - .1 * stage;

  switch (action) {
    case "carry":
    case "struggle": {
      const twist = action === "struggle" ? pulse(t, .07, .57, 2.6, 3.31) : 0;

      const sway = Math.sin(3.4 * time);

      const kick = Math.sin(13.4 * time) * twist * spring;

      return {
        ParamJump: -12,
        ParamHeadY: 6 + 2 * kick,
        ParamRock: 3 * sway + 3 * kick,
        ParamAngleZ: 4 * sway - 5 * kick,
        ParamTail: -.55 * sway,
        ParamTailTip: -.67 * Math.sin(3.4 * time - 1),
        ParamLiftFL: 4 + 8 * twist - 7 * kick,
        ParamLiftFR: 4 + 8 * twist + 7 * kick,
        ParamLiftHL: 7 + 9 * twist + 9 * kick,
        ParamLiftHR: 7 + 9 * twist - 9 * kick,
        ParamStepHL: 8 * kick,
        ParamStepHR: -8 * kick
      };
    }
    case "lick":
    case "wash":
    case "scratch": {
      const paw = pulse(t, .32, 1.03, 2.82, 3.63);

      const lick = action === "lick";

      const rub = action === "scratch";

      const beat = .5 + .5 * Math.sin((rub ? 17 : 7.6) * time);

      return {
        ParamGroom: rub ? 0 : paw,
        ParamScratch: rub ? -paw : 0,
        ParamRub: (lick ? .12 : 1) * beat,
        ParamAngleZ: (rub ? 12 : -5 * beat) * paw,
        ParamHeadY: (5 + 2 * beat) * paw,
        ParamEarL: (rub ? -.79 * beat : .18) * paw,
        ParamMouthOpenY: lick ? .64 * beat * paw : 0,
        ParamEyeLOpen: 1 - paw,
        ParamEyeROpen: 1 - paw,
        ParamTailTip: .35 * beat * paw
      };
    }
    case "roll": {
      const lie = pulse(t, .06, .79, 3.19, 4.07);

      const turn = pulse(t, .65, 1.41, 2.18, 3.12);

      return {
        ParamRest: lie,
        ParamRoll: -turn,
        ParamRock: -11 * turn,
        ParamHeadY: -4 * turn,
        ParamAngleZ: -13 * turn,
        ParamEyeLOpen: 1 - lie,
        ParamEyeROpen: 1 - lie,
        ParamLiftFR: 21 * turn,
        ParamLiftHR: 18 * turn
      };
    }
    case "cuddle": {
      const pat = pulse(t, .13, .64, 1.07, 1.62) + pulse(t, 1.73, 2.14, 2.58, 3.29);

      return {
        ParamGroom: .44 * pat,
        ParamHeadY: -3 * pat,
        ParamAngleZ: 7 * pat,
        ParamSmile: pat,
        ParamEarL: .34 * pat,
        ParamEyeLOpen: 1 - pat,
        ParamEyeROpen: 1 - pat
      };
    }
    default: {
      return {};
    }
  }
}
