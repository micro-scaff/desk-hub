/** 糯米以长耳传递注意力，贴地时后腿向侧面收拢。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import interaction from "./interaction";

/**
 * 根据动作安排先转耳、再转头，洗脸时前掌先合拢再扫过鼻梁。
 * @param input 动作和阶段。
 * @param time 动作时钟，单位为秒。
 * @returns 附加的身体姿势和神态。
 */
export default function display(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action
  } = input;

  const t = time % 4.28;

  switch (action) {
    case "breathe": {
      const inhale = Math.sin(2.18 * time + .16 * Math.sin(2.18 * time));

      return {
        ParamBreath: inhale,
        ParamBob: -1.7 * inhale,
        ParamHeadY: -3 * inhale,
        ParamEarL: .12 * inhale
      };
    }
    case "blink": {
      const slow = pulse(t, .27, .55, .93, 1.29);

      const open = 1 - slow - pulse(t, 2.07, 2.19, 2.28, 2.42);

      return {
        ParamEyeLOpen: open,
        ParamEyeROpen: open ** .85,
        ParamHeadY: 3 * slow,
        ParamEarR: .31 * slow
      };
    }
    case "look": {
      const ear = pulse(t, .02, .28, 1.6, 2.09) - pulse(t, 2.11, 2.37, 3.34, 3.86);

      const look = pulse(t, .31, .78, 1.64, 2.1) - pulse(t, 2.47, 2.95, 3.59, 4.2);

      return {
        ParamEarL: .63 * ear,
        ParamEarR: -.57 * ear,
        ParamEyeBallX: ear,
        ParamHeadX: 6 * look,
        ParamAngleX: .82 * look,
        ParamAngleZ: 7 * look
      };
    }
    case "tail": {
      const flick = pulse(t, .08, .47, 1.13, 1.48) + pulse(t, 2.04, 2.38, 2.98, 3.37);

      return {
        ParamTail: Math.sin(13 * time) * flick,
        ParamBob: -3 * flick,
        ParamPitch: 5 * flick,
        ParamHeadX: 5 * flick,
        ParamAngleX: .7 * flick
      };
    }
    case "turn": {
      const twist = pulse(t, .47, 1.26, 2.23, 3.31);

      const face = pulse(t, .14, .68, 1.91, 2.47) - .58 * pulse(t, 2.54, 3, 3.41, 3.97);

      return {
        ParamAngleX: face,
        ParamEyeBallX: face,
        ParamEarL: .57 * face,
        ParamHeadX: 9 * face,
        ParamRun: twist,
        ParamLiftFL: 14 * Math.sin(Math.PI * twist)
      };
    }
    case "sit":
    case "rise": {
      const stand = pulse(t, .16, 1.03, 2.75, 3.76);

      const back = action === "sit" ? 1 - stand : stand;

      const lean = Math.sin(back * Math.PI);

      return {
        ParamRun: back,
        ParamHeadY: 6 * lean,
        ParamBob: 3 * lean,
        ParamAngleX: .65 * back,
        ParamLiftHL: 12 * lean,
        ParamEarR: .37 * lean
      };
    }
    case "yawn": {
      const jaw = pulse(t, .43, 1.29, 1.61, 2.39);

      const shut = pulse(t, .17, .74, 1.92, 2.68);

      return {
        ParamMouthOpenY: jaw,
        ParamEyeLOpen: 1 - shut,
        ParamEyeROpen: 1 - shut,
        ParamHeadY: -4 * jaw,
        ParamAngleZ: -7 * jaw,
        ParamEarL: .42 * shut,
        ParamEarR: .46 * shut
      };
    }
    case "meow": {
      const grind = pulse(t, .15, .51, 1.74, 2.16) + pulse(t, 2.47, 2.75, 3.31, 3.8);

      const beat = Math.sin(24 * time) * grind;

      return {
        ParamChew: .8 * grind,
        ParamJaw: 2.2 * beat,
        ParamMouthOpenY: .31 * grind + .16 * beat,
        ParamPuff: .36 * grind,
        ParamHeadY: 3 * grind + beat
      };
    }
    default: {
      return interaction(input, time, t);
    }
  }
}
