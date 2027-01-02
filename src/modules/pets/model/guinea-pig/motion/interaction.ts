/** 豚鼠的悬挂、梳洗和亲昵动作。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";

/**
 * 后掌比前掌慢半拍，扭腰时两侧的幅度相反。
 * @param input 角色和试播动作。
 * @param time 连续的动作时钟，单位为秒。
 * @param t 动作循环内的时间，单位为秒。
 * @returns 交互时的关节修正量。
 */
export default function interaction(input: IAvatarProps, time: number, t: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const strength = 1.12 - .12 * stage;

  switch (action) {
    case "carry":
    case "struggle": {
      const restless = action === "struggle" ? pulse(t, .28, .6, 2.04, 2.71) : 0;

      const hind = restless * Math.sin(12 * time) * strength;

      const fore = restless * Math.sin(12 * time - .91) * strength;

      const sway = Math.sin(2.7 * time);

      return {
        ParamJump: -16,
        ParamRock: 3 * sway - 3 * hind,
        ParamHeadY: 7 + 3 * fore,
        ParamAngleZ: 8 * fore,
        ParamEarL: .5 * hind,
        ParamEarR: -.4 * hind,
        ParamLiftFL: 6 + 9 * restless + 9 * fore,
        ParamLiftFR: 6 + 9 * restless - 9 * fore,
        ParamLiftHL: 8 + 6 * restless - 8 * hind,
        ParamLiftHR: 8 + 6 * restless + 8 * hind,
        ParamStepHL: -5 * sway,
        ParamStepHR: 5 * sway
      };
    }
    case "lick":
    case "wash":
    case "scratch": {
      const lift = pulse(t, .23, 1.04, 2.89, 3.74);

      const lick = action === "lick";

      const ear = action === "scratch";

      const stroke = .5 + .5 * Math.sin((ear ? 15.4 : 6.8) * time);

      return {
        ParamGroom: ear ? 0 : lift,
        ParamScratch: ear ? lift : 0,
        ParamRub: lick ? .04 : stroke,
        ParamHeadY: 6 * lift,
        ParamAngleZ: ear ? -12 * lift : 5 * lift * stroke,
        ParamEarR: (ear ? .85 * stroke : .24) * lift,
        ParamJaw: lick ? 3 * stroke * lift : 0,
        ParamEyeLOpen: 1 - lift,
        ParamEyeROpen: 1 - lift,
        ParamMouthOpenY: lick ? .47 * stroke * lift : 0
      };
    }
    case "roll": {
      const lie = pulse(t, .12, .96, 3.18, 4.03);

      const rock = Math.sin(5.5 * time) * pulse(t, .89, 1.29, 2.56, 3.13);

      return {
        ParamRest: lie,
        ParamRock: 7 * rock,
        ParamRoll: rock,
        ParamAngleZ: -9 * rock,
        ParamEyeLOpen: 1 - lie,
        ParamEyeROpen: 1 - lie,
        ParamLiftFL: 8 * (lie + rock),
        ParamLiftFR: 8 * (lie - rock)
      };
    }
    case "cuddle": {
      const press = pulse(t, .11, .68, 1.82, 2.57);

      const tilt = Math.sin(4.41 * time) * press;

      return {
        ParamAngleZ: 12 * tilt,
        ParamHeadX: 8 * tilt,
        ParamHeadY: -5 * press,
        ParamSmile: press,
        ParamEyeLOpen: 1 - press,
        ParamEyeROpen: 1 - press,
        ParamLiftFL: 16 * press
      };
    }
    default: {
      return {};
    }
  }
}
