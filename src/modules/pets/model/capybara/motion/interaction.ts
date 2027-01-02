/** 水豚的悬挂、梳洗和亲昵动作。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";

/**
 * 悬空时宽背起伏缓慢，后脚稍晚于前脚弯曲。
 * @param input 角色和试播动作。
 * @param time 连续的动作时钟，单位为秒。
 * @param t 动作循环内的时间，单位为秒。
 * @returns 交互时的关节修正量。
 */
export default function interaction(input: IAvatarProps, time: number, t: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const effort = 1.15 - .15 * stage;

  switch (action) {
    case "carry":
    case "struggle": {
      const effortful = action === "struggle" ? pulse(t, .4, .79, 2.54, 3.34) : 0;

      const step = effortful * effort * Math.sin(8 * time);

      const rear = effortful * effort * Math.sin(8 * time - .91);

      const sway = Math.sin(2.63 * time);

      return {
        ParamBob: -15 + 2 * sway,
        ParamHeadY: 8 + 4 * step,
        ParamAngleZ: 4 * sway + 3 * step,
        ParamStepFL: 5 * sway - 6 * step,
        ParamStepFR: 5 * sway + 6 * step,
        ParamLiftFL: 13 + 9 * effortful + 9 * step,
        ParamLiftFR: 13 + 9 * effortful - 9 * step,
        ParamLiftHL: 11 + 8 * effortful - 8 * rear,
        ParamLiftHR: 11 + 8 * effortful + 8 * rear
      };
    }
    case "lick": {
      const lick = pulse(t, .51, .84, .98, 1.27) + pulse(t, 1.91, 2.26, 2.38, 2.77);

      return {
        ParamMouthOpenY: .76 * lick,
        ParamSniff: -2.5 * lick,
        ParamHeadX: 4 * lick,
        ParamAngleZ: 6 * lick,
        ParamEyeLOpen: 1 - lick,
        ParamEyeROpen: 1 - lick
      };
    }
    case "wash": {
      const lift = pulse(t, .21, 1.25, 2.79, 3.82);

      const rub = Math.sin(5 * time) * lift;

      return {
        ParamHeadY: 26 * lift,
        ParamHeadX: 8 * lift,
        ParamAngleZ: -8 * lift + 5 * rub,
        ParamPawFrontFR: lift,
        ParamLiftFR: 41 * lift + 8 * rub,
        ParamStepFR: 10 * lift,
        ParamTiltFR: -41 * lift,
        ParamPressureFL: .75 * lift,
        ParamEyeLOpen: 1 - lift,
        ParamEyeROpen: 1 - lift
      };
    }
    case "scratch": {
      const rub = pulse(t, .21, 1.01, 2.47, 3.41);

      const beat = Math.cos(11 * time) * rub;

      return {
        ParamPawFrontHL: rub,
        ParamLiftHL: 51 * rub + 6 * beat,
        ParamStepHL: 3 * rub,
        ParamHeadX: -12 * rub,
        ParamHeadY: 15 * rub,
        ParamAngleZ: -18 * rub,
        ParamEarL: .77 * beat,
        ParamEyeLOpen: 1 - rub
      };
    }
    case "roll": {
      const lie = pulse(t, .12, 1.18, 3.29, 4.45);

      const side = pulse(t, .84, 1.83, 2.79, 3.99);

      return {
        ParamRest: lie,
        ParamPitch: -11 * side,
        ParamHeadX: 8 * side,
        ParamHeadY: 44 * lie,
        ParamAngleZ: 18 * side,
        ParamEyeLOpen: 1 - lie,
        ParamEyeROpen: 1 - lie,
        ParamLiftFL: 11 * side,
        ParamLiftHL: 9 * side
      };
    }
    case "cuddle": {
      const rub = pulse(t, .31, 1.13, 2.18, 3.02);

      const head = Math.sin(3.5 * time) * rub;

      return {
        ParamHeadX: 9 * head,
        ParamAngleZ: 12 * head,
        ParamBlush: rub,
        ParamEyeLOpen: 1 - rub,
        ParamEyeROpen: 1 - rub,
        ParamPawFrontFL: rub,
        ParamLiftFL: 18 * rub,
        ParamTiltFL: -28 * rub
      };
    }
    default: {
      return {};
    }
  }
}
