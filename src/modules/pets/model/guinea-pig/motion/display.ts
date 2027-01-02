/** 芋圆以宽腰、下颌和耳垂带动各种日常动作。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import interaction from "./interaction";

/**
 * 抬掌时先让另一侧承重，横向磨牙时让鼻唇和脸颊一起偏移。
 * @param input 动作和阶段。
 * @param time 动作时钟，单位为秒。
 * @returns 附加的身体姿势和神态。
 */
export default function display(input: IAvatarProps, time: number): Record<string, number> {
  const {
    action
  } = input;

  const t = time % 4.24;

  switch (action) {
    case "breathe": {
      const air = Math.sin(time * 1.97);

      return {
        ParamBreath: air,
        ParamBob: -2 * air,
        ParamHeadY: -2.6 * air,
        ParamPuff: .33 + .21 * air
      };
    }
    case "blink": {
      const shut = pulse(t, .21, .64, 1.03, 1.66);

      return {
        ParamEyeLOpen: 1 - shut,
        ParamEyeROpen: 1 - shut ** .91,
        ParamHeadY: 3 * shut,
        ParamEarL: .4 * shut
      };
    }
    case "look": {
      const eyes = pulse(t, .02, .28, 1.47, 1.84) - pulse(t, 2.1, 2.42, 3.34, 3.75);

      const turn = pulse(t, .31, .89, 1.52, 2) - pulse(t, 2.3, 2.94, 3.37, 4.12);

      return {
        ParamEyeBallX: eyes,
        ParamEyeBallY: .36 * eyes,
        ParamHeadX: 8 * turn,
        ParamAngleX: .64 * turn,
        ParamAngleZ: -6 * turn,
        ParamEarL: .52 * eyes
      };
    }
    case "tail": {
      const sway = Math.sin(6.1 * time) * pulse(t, .13, .68, 2.49, 3.13);

      return {
        ParamPitch: 11 * sway,
        ParamHeadX: -6 * sway,
        ParamAngleZ: -7 * sway,
        ParamLiftHR: Math.max(0, 8 * sway),
        ParamLiftHL: Math.max(0, -8 * sway)
      };
    }
    case "turn": {
      const twist = pulse(t, .64, 1.41, 2.23, 3.58);

      const look = pulse(t, .21, .73, 2.15, 2.77) - .68 * pulse(t, 2.75, 3.18, 3.61, 4.2);

      return {
        ParamRun: twist,
        ParamHeadX: 8 * look,
        ParamAngleX: look,
        ParamEyeBallX: look,
        ParamLiftFL: 16 * Math.sin(Math.PI * twist),
        ParamPitch: -4 * look
      };
    }
    case "sit":
    case "rise": {
      const stand = pulse(t, .18, 1.16, 2.61, 3.86);

      const load = Math.sin(Math.PI * stand);

      const up = action === "rise" ? stand : 1 - stand;

      return {
        ParamRun: up,
        ParamHeadY: 6 * load,
        ParamAngleX: .72 * up,
        ParamLiftFR: 11 * load,
        ParamBob: 3 * load,
        ParamEarR: .51 * load
      };
    }
    case "yawn": {
      const open = pulse(t, .57, 1.31, 1.82, 2.53);

      const shut = pulse(t, .21, .79, 2.1, 2.97);

      return {
        ParamEyeLOpen: 1 - shut,
        ParamEyeROpen: 1 - shut,
        ParamHeadY: -7 * open,
        ParamAngleY: -.64 * open,
        ParamMouthOpenY: open,
        ParamEarR: .54 * shut
      };
    }
    case "meow": {
      const song = pulse(t, .15, .47, 1.53, 1.98) + pulse(t, 2.24, 2.51, 2.78, 3.17);

      const jaw = .5 + .5 * Math.sin(16 * time);

      return {
        ParamPuff: song * (.24 + .49 * jaw),
        ParamMouthOpenY: song * (.22 + .58 * jaw),
        ParamJaw: 2 * jaw * song,
        ParamHeadY: -5 * song - 2 * jaw * song,
        ParamEarR: .5 * jaw * song
      };
    }
    default: {
      return interaction(input, time, t);
    }
  }
}
