/** 豆豆用颊囊、短爪和耳根表达好奇与亲昵。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import interaction from "./interaction";

/**
 * 双爪搓脸时手腕沿鼻尖上下，悬空挣扎时前后掌错开。
 * @param input 动作和阶段。
 * @param time 动作时钟，单位为秒。
 * @returns 附加的身体姿势和神态。
 */
export default function display(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action
  } = input;

  const t = time % 3.71;

  switch (action) {
    case "breathe": {
      const s = Math.sin(2.72 * time);

      return {
        ParamBreath: s,
        ParamHeadY: -3.1 * s,
        ParamBob: -1.8 * s,
        ParamPuff: .39 + .28 * s
      };
    }
    case "blink": {
      const close = pulse(t, .14, .38, .62, .95) + pulse(t, 1.22, 1.37, 1.47, 1.61);

      return {
        ParamEyeLOpen: 1 - close,
        ParamEyeROpen: 1 - close ** .9,
        ParamHeadY: 2 * close,
        ParamPuff: .51 * close
      };
    }
    case "look": {
      const gaze = pulse(t, .03, .29, 1.09, 1.45) - pulse(t, 1.63, 1.93, 2.61, 2.92);

      const face = pulse(t, .21, .58, 1.14, 1.67) - pulse(t, 1.85, 2.23, 2.79, 3.32);

      return {
        ParamEyeBallX: gaze,
        ParamEyeBallY: -.42 * gaze,
        ParamAngleX: .72 * face,
        ParamAngleZ: 8 * face,
        ParamHeadX: 6 * face,
        ParamEarR: .45 * gaze
      };
    }
    case "tail": {
      const puff = pulse(t, .03, .69, 2.11, 2.61);

      const cheek = Math.sin(4.2 * time) * puff;

      return {
        ParamPuff: puff,
        ParamCheek: .19 * cheek,
        ParamHeadX: 5 * cheek,
        ParamAngleZ: 9 * cheek,
        ParamGroom: .68 * puff,
        ParamSmile: puff
      };
    }
    case "turn": {
      const side = pulse(t, .24, 1, 1.86, 2.72);

      const shift = pulse(t, .04, .52, 1.67, 2.16) - .74 * pulse(t, 2.23, 2.56, 2.89, 3.32);

      return {
        ParamRun: side,
        ParamAngleX: shift,
        ParamEyeBallX: shift,
        ParamAngleZ: 6 * shift,
        ParamLiftHL: 14 * Math.sin(Math.PI * side),
        ParamHeadX: 7 * shift
      };
    }
    case "sit":
    case "rise": {
      const tall = pulse(t, .12, .76, 2.56, 3.39);

      const sit = action === "sit" ? tall : 1 - tall;

      const load = Math.sin(Math.PI * sit);

      return {
        ParamRun: 1 - sit,
        ParamBob: 6 * load,
        ParamHeadY: 4 * load - 3 * sit,
        ParamGroom: .21 * sit,
        ParamLiftFR: 12 * load,
        ParamAngleX: .58 * (1 - sit)
      };
    }
    case "yawn": {
      const open = pulse(t, .33, 1.02, 1.32, 1.96);

      const shut = pulse(t, .18, .61, 1.56, 2.37);

      return {
        ParamMouthOpenY: open,
        ParamAngleZ: -8 * shut,
        ParamHeadY: -7 * open,
        ParamEyeLOpen: 1 - shut,
        ParamEyeROpen: 1 - shut,
        ParamPuff: .35 * (1 - open)
      };
    }
    case "meow": {
      const squeak = pulse(t, .23, .42, .49, .77) + pulse(t, .96, 1.12, 1.2, 1.45) + pulse(t, 1.68, 1.83, 1.93, 2.26);

      return {
        ParamMouthOpenY: .82 * squeak,
        ParamHeadY: -5 * squeak,
        ParamPuff: .52 * squeak,
        ParamEarR: .38 * squeak
      };
    }
    default: {
      return interaction(input, time, t);
    }
  }
}
