/** 仓鼠的悬挂、梳洗和亲昵动作。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";

/**
 * 离地时先收掌，随后两侧后掌小幅配合挣扎。
 * @param input 角色和试播动作。
 * @param time 连续的动作时钟，单位为秒。
 * @param t 动作循环内的时间，单位为秒。
 * @returns 交互时的关节修正量。
 */
export default function interaction(input: IAvatarProps, time: number, t: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const quick = 1.18 - .14 * stage;

  switch (action) {
    case "carry":
    case "struggle": {
      const wriggle = action === "struggle" ? pulse(t, .11, .42, 2.48, 2.91) : 0;

      const kick = Math.sin(18 * time) * wriggle * quick;

      const drift = Math.sin(4.1 * time);

      return {
        ParamJump: -15,
        ParamRock: 4 * drift + 2 * kick,
        ParamAngleZ: 3 * drift - 5 * kick,
        ParamHeadY: 5 + 3 * kick,
        ParamPuff: .62 * wriggle,
        ParamEarL: .56 * wriggle,
        ParamStepFL: -6 * kick,
        ParamStepFR: 6 * kick,
        ParamLiftFL: 5 + 9 * wriggle + 7 * kick,
        ParamLiftFR: 5 + 9 * wriggle - 7 * kick,
        ParamLiftHL: 6 + 6 * wriggle - 7 * kick,
        ParamLiftHR: 6 + 6 * wriggle + 7 * kick
      };
    }
    case "lick":
    case "wash":
    case "scratch": {
      const reach = pulse(t, .2, .79, 2.48, 3.17);

      const scratch = action === "scratch";

      const lick = action === "lick";

      const beat = .5 + .5 * Math.cos((scratch ? 22 : 11) * time);

      return {
        ParamGroom: scratch ? 0 : reach,
        ParamScratch: scratch ? reach : 0,
        ParamRub: lick ? 0 : beat,
        ParamMouthOpenY: lick ? .56 * beat * reach : 0,
        ParamHeadY: (4 + 2 * beat) * reach,
        ParamAngleZ: (scratch ? -13 : 4 * beat) * reach,
        ParamEarR: (scratch ? .8 * beat : .3) * reach,
        ParamEyeLOpen: 1 - reach,
        ParamEyeROpen: 1 - reach,
        ParamPuff: .38 * beat
      };
    }
    case "roll": {
      const rest = pulse(t, .07, .56, 2.72, 3.48);

      const roll = pulse(t, .53, 1.17, 1.86, 2.68);

      return {
        ParamRest: rest,
        ParamRock: -12 * roll,
        ParamAngleZ: -14 * roll,
        ParamRoll: -roll,
        ParamEyeLOpen: 1 - rest,
        ParamEyeROpen: 1 - rest,
        ParamLiftFR: 21 * roll,
        ParamLiftHR: 17 * roll
      };
    }
    case "cuddle": {
      const hug = pulse(t, .07, .56, 1.68, 2.27);

      const sway = Math.sin(5 * time) * hug;

      return {
        ParamGroom: .48 * hug,
        ParamHeadX: 7 * sway,
        ParamAngleZ: 9 * sway,
        ParamPuff: .76 * hug,
        ParamSmile: hug,
        ParamEyeLOpen: 1 - hug,
        ParamEyeROpen: 1 - hug
      };
    }
    default: {
      return {};
    }
  }
}
