/** 松鼠观察、坐起、收掌和侧身梳理时的平衡姿势。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";

/**
 * 在原地姿态上叠加分龄试播动作，抬爪前后由另一侧支撑。
 * @param input 所选动作与成长阶段。
 * @param t 动作内的秒数。
 * @param p 当前时刻的自然姿势。
 * @returns 求解后的动作关节。
 */
export default function detail(input: IAvatarProps, t: number, p: Record<string, number>): Record<string, number> {
  const {
    action, stage
  } = input;

  const phase = t % 3.58;

  const hold = pulse(phase, .18, .78, 2.42, 3.3);

  const spring = 1.16 - .13 * stage;

  const flick = hold * Math.sin(6.4 * t);

  switch(action) {
    case "breathe": {
      p.ParamPuff = .2 + .2 * p.ParamBreath;
      p.ParamHeadY *= 2.2;
      p.ParamBob = -1.8 * p.ParamBreath;
      p.ParamEarL = .24 * p.ParamBreath;

      break;
    }
    case "blink": {
      const blink = pulse(phase, .14, .28, .39, .66) + pulse(phase, .77, .96, 1.18, 1.54);

      p.ParamEyeLOpen = 1 - blink;
      p.ParamEyeROpen = 1 - blink ** 1.25;
      p.ParamHeadY = 4 * blink;
      p.ParamEarR = .42 * blink;

      break;
    }
    case "look":
    case "turn": {
      const turn = action === "turn";

      const gaze = pulse(phase, .09, .32, .84, 1.18) - pulse(phase, 1.38, 1.56, 2.79, 3.08);

      const lean = pulse(phase, .24, .56, .93, 1.45) - pulse(phase, 1.61, 1.99, 2.94, 3.48);

      p.ParamEyeBallX = gaze;
      p.ParamEyeBallY = turn ? 0 : -.64 * hold;
      p.ParamHeadX = (turn ? 11 : 3) * lean;
      p.ParamHeadY = (turn ? -4 : -9) * hold;
      p.ParamAngleX = (turn ? 1 : .46) * lean;
      p.ParamAngleZ = (turn ? 8 : 3) * lean;
      p.ParamTail = -.79 * lean;
      p.ParamEarL = .61 * gaze;

      break;
    }
    case "tail": {
      p.ParamTail = .94 * Math.sin(4.8 * t);
      p.ParamTailTip = .93 * Math.sin(4.8 * t - 1.3);
      p.ParamHeadX = -3.1 * p.ParamTail;
      p.ParamAngleZ = -4 * p.ParamTail;

      break;
    }
    case "sit":
    case "rise": {
      const stand = action === "sit" ? 1 - hold : hold;

      const shift = Math.sin(stand * Math.PI);

      p.ParamRun = stand;
      p.ParamHeadY = 9 * shift;
      p.ParamAngleX = .81 * stand;
      p.ParamTail = .66 * shift;
      p.ParamPitch = 7 * shift;
      p.ParamLiftFL = 13 * shift;
      p.ParamLiftFR = 7 * shift;

      break;
    }
    case "meow":
    case "yawn": {
      const long = action === "yawn";

      const gape = long ? hold : Math.max(0, flick);

      p.ParamHeadY = -8 * spring * gape;
      p.ParamAngleY = -.32 * gape;
      p.ParamMouthOpenY = gape;
      p.ParamEyeLOpen = 1 - (long ? 1 : .22) * gape;
      p.ParamEyeROpen = p.ParamEyeLOpen;
      p.ParamPuff = .67 * gape;
      p.ParamEarL = -.47 * gape;

      break;
    }
    case "carry":
    case "struggle": {
      const kick = action === "struggle" ? hold * Math.sin(15 * t) : 0;

      p.ParamJump = -17 + 2.6 * flick;
      p.ParamAngleZ = 5 * flick + 7 * kick;
      p.ParamGroom = .3 - .22 * kick;
      p.ParamStepFL = -6 + 6 * kick;
      p.ParamStepFR = 6 + 6 * kick;
      p.ParamLiftHL = 9 + 9 * kick;
      p.ParamLiftHR = 9 - 9 * kick;
      p.ParamTail = -.66 * flick;

      break;
    }
    case "lick":
    case "wash": {
      const wash = action === "wash";

      const stroke = Math.sin((wash ? 13 : 7) * t);

      p.ParamGroom = (wash ? 1 : .63) * hold;
      p.ParamRub = wash ? stroke : -.68 + .32 * stroke;
      p.ParamHeadY = (wash ? 6 : 14) * hold + 2 * flick;
      p.ParamAngleY = .39 * hold;
      p.ParamPuff = .52 * hold;
      p.ParamEyeLOpen = 1 - (wash ? 1 : .55) * hold;
      p.ParamEyeROpen = p.ParamEyeLOpen;

      break;
    }
    case "scratch": {
      const tap = hold * Math.sin(19 * t);

      p.ParamLiftFL = 38 * hold + 7 * tap;
      p.ParamStepFL = -23 * hold;
      p.ParamTiltFL = -16 * hold;
      p.ParamHeadX = -9 * hold;
      p.ParamHeadY = 12 * hold;
      p.ParamAngleZ = -11 * hold;
      p.ParamEarL = -.66 * tap;
      p.ParamEyeLOpen = 1 - hold;

      break;
    }
    case "roll": {
      const side = hold * Math.sin(3.8 * t);

      p.ParamRest = 1;
      p.ParamRoll = side;
      p.ParamHeadX = 12 * side;
      p.ParamAngleZ = 19 * side;
      p.ParamPitch = -8 * side;
      p.ParamLiftHL = 14 * hold;
      p.ParamLiftFL = 18 * hold;
      p.ParamTail = -.92 * side;
      p.ParamEyeLOpen = 1 - hold;
      p.ParamEyeROpen = p.ParamEyeLOpen;

      break;
    }
    case "cuddle": {
      p.ParamHeadX = 7 * flick;
      p.ParamAngleZ = 11 * flick;
      p.ParamSmile = hold;
      p.ParamGroom = .52 * hold;
      p.ParamPuff = .86 * hold;
      p.ParamRub = .77 * flick;

      break;
    }
    default: {
      return p;
    }
  }

  return p;
}
