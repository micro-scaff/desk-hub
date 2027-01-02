/** 刺猬的悬挂、梳洗和亲昵动作。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";

/**
 * 先收背刺再收掌，身体扭动的同时保持小腿与躯干连接。
 * @param input 角色和试播动作。
 * @param time 连续的动作时钟，单位为秒。
 * @param t 动作循环内的时间，单位为秒。
 * @returns 交互时的关节修正量。
 */
export default function interaction(input: IAvatarProps, time: number, t: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const energy = 1.11 - .1 * stage;

  switch (action) {
    case "carry":
    case "struggle": {
      const fear = action === "struggle" ? pulse(t, .16, .51, 2.4, 3.02) : 0;

      const kick = energy * fear * Math.sin(16 * time);

      const sway = Math.sin(3.61 * time);

      return {
        ParamBob: -11 + 2 * sway,
        ParamHeadY: 9 + 3 * kick,
        ParamAngleZ: 5 * sway + 4 * kick,
        ParamStepFL: 7 * sway,
        ParamStepFR: 6 * sway,
        ParamLiftFL: 12 + 8 * fear + 7 * kick,
        ParamLiftFR: 12 + 8 * fear - 7 * kick,
        ParamLiftHL: 9 + 7 * fear - 8 * kick,
        ParamLiftHR: 9 + 7 * fear + 8 * kick
      };
    }
    case "lick": {
      const lap = pulse(t, .47, .65, .76, .96) + pulse(t, 1.28, 1.46, 1.58, 1.84) + pulse(t, 2.24, 2.48, 2.58, 2.87);

      return {
        ParamMouthOpenY: .76 * lap,
        ParamSniff: -3 * lap,
        ParamHeadY: 5 * lap,
        ParamEyeLOpen: 1 - lap,
        ParamEyeROpen: 1 - lap
      };
    }
    case "wash": {
      const sweep = pulse(t, .19, .89, 2.46, 3.32);

      const rub = Math.sin(9 * time) * sweep;

      return {
        ParamPawFrontFL: sweep,
        ParamPawFrontFR: sweep,
        ParamLiftFL: 42 * sweep + 6 * rub,
        ParamLiftFR: 42 * sweep - 6 * rub,
        ParamStepFL: 9 * sweep,
        ParamStepFR: -9 * sweep,
        ParamTiltFL: 31 * sweep,
        ParamTiltFR: -31 * sweep,
        ParamHeadY: 23 * sweep,
        ParamEyeLOpen: 1 - sweep,
        ParamEyeROpen: 1 - sweep,
        ParamAngleZ: 6 * rub
      };
    }
    case "scratch": {
      const curl = pulse(t, .27, .98, 2.4, 3.16);

      const rub = Math.sin(15 * time) * curl;

      return {
        ParamHeadX: -14 * curl,
        ParamHeadY: 18 * curl,
        ParamPawFrontHL: curl,
        ParamAngleZ: -16 * curl,
        ParamLiftHL: 51 * curl + 7 * rub,
        ParamStepHL: 4 * curl,
        ParamPitch: 4 * rub,
        ParamEarL: .68 * rub,
        ParamEyeLOpen: 1 - curl
      };
    }
    case "roll": {
      const fold = pulse(t, .14, 1, 2.63, 3.71);

      const rock = Math.sin(4.5 * time) * fold;

      return {
        ParamRest: fold,
        ParamCurl: .96 * fold,
        ParamHeadY: 26 * fold,
        ParamAngleZ: 12 * rock,
        ParamEyeLOpen: 1 - fold,
        ParamEyeROpen: 1 - fold,
        ParamBreath: rock
      };
    }
    case "cuddle": {
      const lift = pulse(t, .16, .54, .78, 1.33) + pulse(t, 1.57, 1.96, 2.17, 2.76);

      return {
        ParamPawFrontFL: lift,
        ParamLiftFL: 25 * lift,
        ParamTiltFL: -21 * lift,
        ParamBlush: lift,
        ParamHeadX: 7 * lift,
        ParamAngleZ: 11 * lift,
        ParamEyeLOpen: 1 - lift,
        ParamEyeROpen: 1 - lift
      };
    }
    default: {
      return {};
    }
  }
}
