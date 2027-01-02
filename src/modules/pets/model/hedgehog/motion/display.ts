/** 栗子由鼻尖带动头部，小步转向，受惊时先缩掌再团起。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import interaction from "./interaction";

/**
 * 让软刺、两侧耳根和前足随不同姿态延迟响应。
 * @param input 动作和阶段。
 * @param time 动作时钟，单位为秒。
 * @returns 附加的身体姿势和神态。
 */
export default function display(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action
  } = input;

  const t = time % 4.17;

  switch (action) {
    case "breathe": {
      const air = Math.sin(2.84 * time);

      return {
        ParamBreath: air,
        ParamBob: 3 * air,
        ParamHeadY: 2 * air,
        ParamEarR: .21 * air
      };
    }
    case "blink": {
      const shut = pulse(t, .16, .43, .7, 1.11) + .79 * pulse(t, 1.55, 1.69, 1.81, 2);

      return {
        ParamEyeLOpen: 1 - shut,
        ParamEyeROpen: 1 - shut ** .87,
        ParamHeadY: 4 * shut,
        ParamSniff: -1.3 * shut
      };
    }
    case "look": {
      const nose = pulse(t, .07, .34, 1.23, 1.67) - pulse(t, 1.81, 2.14, 3.09, 3.51);

      const face = pulse(t, .29, .84, 1.38, 1.92) - pulse(t, 2.07, 2.59, 3.23, 3.92);

      return {
        ParamAngleX: .91 * face,
        ParamEyeBallX: nose,
        ParamAngleZ: 9 * face,
        ParamHeadX: 8 * face,
        ParamEarR: .41 * nose
      };
    }
    case "tail": {
      const flick = pulse(t, .37, .64, 1.32, 1.68) + pulse(t, 2.21, 2.48, 2.99, 3.31);

      const shake = Math.sin(time * 18) * flick;

      return {
        ParamBreath: shake,
        ParamEarL: .54 * shake,
        ParamEarR: -.46 * shake,
        ParamPitch: 4 * shake,
        ParamHeadY: 6 * flick,
        ParamAngleZ: 5 * shake,
        ParamSniff: -2 * flick
      };
    }
    case "turn": {
      const turn = pulse(t, .38, 1.44, 2.14, 3.18);

      const eyes = pulse(t, .14, .67, 1.79, 2.39) - .78 * pulse(t, 2.44, 2.87, 3.31, 3.92);

      return {
        ParamRun: turn,
        ParamAngleX: eyes,
        ParamEyeBallX: eyes,
        ParamHeadX: 8 * eyes,
        ParamSniff: 2 * eyes,
        ParamLiftFL: 11 * Math.sin(Math.PI * turn)
      };
    }
    case "sit":
    case "rise": {
      const up = pulse(t, .21, .97, 2.64, 3.65);

      const load = Math.sin(Math.PI * up);

      const onFeet = action === "sit" ? 1 - up : up;

      return {
        ParamRun: onFeet,
        ParamAngleX: .83 * onFeet,
        ParamBob: 4 * load,
        ParamHeadY: 7 * load,
        ParamLiftFR: 8 * load
      };
    }
    case "yawn": {
      const jaw = pulse(t, .47, 1.04, 1.46, 2.13);

      const shut = pulse(t, .18, .7, 1.87, 2.61);

      return {
        ParamMouthOpenY: jaw,
        ParamHeadY: -8 * jaw,
        ParamAngleZ: -9 * jaw,
        ParamEyeLOpen: 1 - shut,
        ParamEyeROpen: 1 - shut
      };
    }
    case "meow": {
      const search = pulse(t, .28, .91, 2.24, 2.94);

      const sniff = Math.sin(18 * time) * search;

      return {
        ParamHeadY: -10 * search + 1.4 * sniff,
        ParamHeadX: 12 * search,
        ParamSniff: 2.31 * sniff,
        ParamEyeBallY: -.44 * search,
        ParamMouthOpenY: .27 * search
      };
    }
    default: {
      return interaction(input, time, t);
    }
  }
}
