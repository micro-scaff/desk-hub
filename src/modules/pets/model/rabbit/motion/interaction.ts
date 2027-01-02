/** 兔子的悬挂、梳洗和亲昵动作。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";

/**
 * 抱起时后腿放松，受惊时前短后长交替蹬伸。
 * @param input 角色和试播动作。
 * @param time 连续的动作时钟，单位为秒。
 * @param t 动作循环内的时间，单位为秒。
 * @returns 交互时的关节修正量。
 */
export default function interaction(input: IAvatarProps, time: number, t: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const spring = 1.11 - .11 * stage;

  switch (action) {
    case "carry":
    case "struggle": {
      const flee = action === "struggle" ? pulse(t, .14, .58, 2.37, 3.08) : 0;

      const kick = Math.sin(14 * time) * spring * flee;

      const swing = Math.sin(3.8 * time);

      return {
        ParamJump: -9,
        ParamHeadY: 7 + 2 * kick,
        ParamAngleZ: 3 * swing + 4 * kick,
        ParamEarR: .66 * flee,
        ParamEarL: .56 * flee,
        ParamLiftFL: 13 + 7 * kick,
        ParamLiftFR: 12 - 6 * kick,
        ParamStepFL: 6 * swing,
        ParamStepFR: 7 * swing,
        ParamLiftHL: 5 + 10 * flee - 9 * kick,
        ParamLiftHR: 5 + 10 * flee + 9 * kick,
        ParamTiltHL: 17 * kick,
        ParamTiltHR: -17 * kick
      };
    }
    case "lick":
    case "wash":
    case "scratch": {
      const wipe = action === "wash";

      const ear = action === "scratch";

      const lift = pulse(t, .31, .98, 2.82, 3.57);

      const rub = .5 + .5 * Math.cos((ear ? 19 : 7.6) * time);

      const lick = pulse(t, .92, 1.09, 1.18, 1.41) + (wipe ? 0 : pulse(t, 1.83, 2.02, 2.19, 2.42));

      return {
        ParamGroom: ear ? 0 : lift,
        ParamScratch: ear ? -lift : 0,
        ParamRub: ear || wipe ? rub : .08 * lick,
        ParamMouthOpenY: ear ? 0 : .51 * lick,
        ParamHeadY: 6 * lift,
        ParamAngleZ: ear ? 13 * lift : -4 * lift * rub,
        ParamEarL: ear ? -.64 * lift * rub : .34 * lift,
        ParamEyeLOpen: 1 - lift,
        ParamEyeROpen: 1 - lift
      };
    }
    case "roll": {
      const lie = pulse(t, .04, .74, 3.26, 4);

      const side = pulse(t, .59, 1.51, 2.34, 3.21);

      return {
        ParamRest: lie,
        ParamRoll: side,
        ParamRock: 9 * side,
        ParamAngleZ: 10 * side,
        ParamLiftFL: 21 * side,
        ParamLiftHL: 15 * side,
        ParamEyeLOpen: 1 - lie,
        ParamEyeROpen: 1 - lie
      };
    }
    case "cuddle": {
      const hug = pulse(t, .07, .63, 1.19, 1.85) + pulse(t, 2.11, 2.57, 2.88, 3.44);

      return {
        ParamGroom: .63 * hug,
        ParamHeadY: 4 * hug,
        ParamSmile: hug,
        ParamBlush: hug,
        ParamAngleZ: 8 * hug,
        ParamEarR: .51 * hug,
        ParamEyeLOpen: 1 - hug,
        ParamEyeROpen: 1 - hug
      };
    }
    default: {
      return {};
    }
  }
}
