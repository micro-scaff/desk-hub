/** 柚子抬肩再起身，耳朵回应呼唤，侧卧时收掌。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import interaction from "./interaction";

/**
 * 保留宽躯干的重量，让小幅耳部动作先于头颈和四足。
 * @param input 动作和阶段。
 * @param time 动作时钟，单位为秒。
 * @returns 附加的身体姿势和神态。
 */
export default function display(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action
  } = input;

  const t = time % 4.78;

  switch (action) {
    case "breathe": {
      const inhale = Math.sin(time * 1.75);

      return {
        ParamBreath: inhale,
        ParamBob: -3.4 * inhale,
        ParamHeadY: -2.7 * inhale,
        ParamEarR: .24 * inhale
      };
    }
    case "blink": {
      const shut = pulse(t, .19, .73, 1.43, 2.03);

      return {
        ParamEyeLOpen: 1 - shut,
        ParamEyeROpen: 1 - shut ** .88,
        ParamHeadY: 5 * shut,
        ParamEarL: -.38 * shut
      };
    }
    case "look": {
      const gaze = pulse(t, .07, .5, 1.48, 1.91) - pulse(t, 2.03, 2.52, 3.52, 3.94);

      const face = pulse(t, .42, 1.23, 1.66, 2.23) - .79 * pulse(t, 2.47, 3.28, 3.7, 4.47);

      return {
        ParamEyeBallX: gaze,
        ParamAngleX: .86 * face,
        ParamAngleZ: -5 * face,
        ParamHeadX: 8 * face,
        ParamEarR: .44 * gaze
      };
    }
    case "tail": {
      const left = pulse(t, .22, .57, .7, .98) + pulse(t, 2.21, 2.44, 2.56, 2.89);

      const right = pulse(t, .94, 1.22, 1.31, 1.72) + pulse(t, 2.49, 2.81, 2.96, 3.33);

      return {
        ParamEarL: -left,
        ParamEarR: right,
        ParamAngleZ: 5 * (right - left),
        ParamHeadY: 4 * right
      };
    }
    case "turn": {
      const walk = pulse(t, .51, 1.63, 2.49, 3.91);

      const face = pulse(t, .09, .82, 2.01, 2.77) - .74 * pulse(t, 2.78, 3.36, 3.89, 4.54);

      return {
        ParamRun: walk,
        ParamAngleX: face,
        ParamEyeBallX: face,
        ParamHeadX: 9 * face,
        ParamLiftFL: 13 * Math.sin(Math.PI * walk),
        ParamEarR: .41 * face
      };
    }
    case "sit":
    case "rise": {
      const slide = pulse(t, .24, 1.48, 2.89, 4.18);

      const up = action === "sit" ? 1 - slide : slide;

      const load = Math.sin(Math.PI * up);

      return {
        ParamRun: up,
        ParamAngleX: .84 * up,
        ParamBob: 6 * load,
        ParamHeadY: 6 * load,
        ParamLiftFR: 12 * load,
        ParamPressureHL: .86 * load
      };
    }
    case "yawn": {
      const shut = pulse(t, .23, .89, 2.57, 3.27);

      const jaw = pulse(t, .58, 1.52, 2.01, 2.87);

      return {
        ParamEyeLOpen: 1 - shut,
        ParamEyeROpen: 1 - shut,
        ParamMouthOpenY: jaw,
        ParamHeadY: -9 * jaw,
        ParamAngleZ: -6 * jaw,
        ParamEarL: -.46 * shut
      };
    }
    case "meow": {
      const hum = pulse(t, .27, .67, .89, 1.38) + pulse(t, 1.86, 2.21, 2.36, 2.91);

      return {
        ParamSniff: 2 * hum,
        ParamMouthOpenY: .54 * hum,
        ParamHeadY: 5 * hum,
        ParamBob: -4 * hum,
        ParamEarR: .54 * hum
      };
    }
    default: {
      return interaction(input, time, t);
    }
  }
}
