/** 云朵用蓬尾平衡躯干，耳缘先于头部朝向声音。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import interaction from "./interaction";

/**
 * 耳廓转向、前掌梳洗、侧翻和起坐分别控制尾巴的收放。
 * @param input 动作和阶段。
 * @param time 动作时钟，单位为秒。
 * @returns 附加的身体姿势和神态。
 */
export default function display(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action
  } = input;

  const t = time % 4.31;

  switch (action) {
    case "breathe": {
      const breathe = Math.sin(time * 1.86);

      return {
        ParamBreath: breathe,
        ParamBob: -2.3 * breathe,
        ParamHeadY: -3 * breathe,
        ParamTailTip: .37 * Math.sin(time * 1.86 - .74)
      };
    }
    case "blink": {
      const shut = pulse(t, .37, .58, .89, 1.28) + .82 * pulse(t, 1.5, 1.66, 1.71, 1.93);

      return {
        ParamHeadY: 3 * shut,
        ParamEyeLOpen: 1 - shut ** .93,
        ParamEyeROpen: 1 - shut,
        ParamEarL: -.31 * shut
      };
    }
    case "look": {
      const ears = pulse(t, .07, .33, 1.14, 1.54) - pulse(t, 1.68, 2.03, 3.03, 3.51);

      const face = pulse(t, .31, .81, 1.43, 1.93) - pulse(t, 2.06, 2.66, 3.37, 4.03);

      return {
        ParamEarL: .71 * ears,
        ParamEarR: -.59 * ears,
        ParamAngleZ: -7 * face,
        ParamAngleX: .71 * face,
        ParamHeadX: 4 * face,
        ParamEyeBallX: ears
      };
    }
    case "tail": {
      const lift = pulse(t, .13, .61, 2.88, 3.71);

      const arc = lift * Math.sin(4.31 * time);

      return {
        ParamTail: arc,
        ParamTailTip: lift * Math.sin(4.31 * time - 1.37),
        ParamAngleX: -.57 * lift,
        ParamPitch: 5 * arc,
        ParamAngleZ: -4 * arc,
        ParamHeadX: -5 * lift
      };
    }
    case "turn": {
      const spin = pulse(t, .51, 1.25, 2.31, 3.32);

      const gaze = pulse(t, .14, .84, 2.03, 2.61) - pulse(t, 2.59, 2.98, 3.39, 4);

      return {
        ParamRun: spin,
        ParamAngleX: .92 * gaze,
        ParamEyeBallX: gaze,
        ParamLiftHL: 14 * Math.sin(Math.PI * spin),
        ParamEarL: .53 * gaze,
        ParamTailTip: -.83 * spin
      };
    }
    case "sit":
    case "rise": {
      const up = pulse(t, .17, .91, 2.82, 3.74);

      const shift = Math.sin(Math.PI * up);

      const stand = action === "sit" ? 1 - up : up;

      return {
        ParamRun: stand,
        ParamLiftFL: 8 * shift,
        ParamBob: 5 * shift,
        ParamHeadY: 4 * shift,
        ParamAngleX: .68 * stand,
        ParamTail: -.53 * shift,
        ParamTailTip: .62 * shift
      };
    }
    case "yawn": {
      const shut = pulse(t, .19, .74, 2.24, 2.87);

      const gape = pulse(t, .47, 1.26, 1.62, 2.33);

      return {
        ParamHeadY: -8 * gape,
        ParamEyeLOpen: 1 - shut,
        ParamEyeROpen: 1 - shut,
        ParamMouthOpenY: gape,
        ParamEarL: .52 * shut,
        ParamEarR: .46 * shut,
        ParamAngleZ: -9 * gape
      };
    }
    case "meow": {
      const call = pulse(t, .21, .46, .83, 1.17) + pulse(t, 1.71, 2.08, 2.21, 2.67);

      return {
        ParamHeadY: -4 * call,
        ParamAngleZ: -5 * call,
        ParamPuff: .29 * call,
        ParamMouthOpenY: .68 * call,
        ParamEarR: .48 * call
      };
    }
    default: {
      return interaction(input, time, t);
    }
  }
}
