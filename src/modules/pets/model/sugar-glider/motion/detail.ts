/** 蜜袋鼯以转耳定位，攀附时收拢四掌，静止时保持飞膜闭合。 */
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

  const phase = t % 4.16;

  const hold = pulse(phase, .28, 1.03, 2.7, 3.86);

  const tip = Math.sin(4.94 * t) * hold;

  const energy = 1.18 - .14 * stage;

  switch(action) {
    case "breathe": {
      p.ParamHeadY *= 2.45;
      p.ParamBob = -2.4 * p.ParamBreath;
      p.ParamTailTip = .48 * p.ParamBreath;
      p.ParamEarR = .15 * p.ParamBreath;

      break;
    }
    case "blink": {
      const close = pulse(phase, .24, .54, .7, .99) + pulse(phase, 2.04, 2.46, 2.62, 3.1);

      p.ParamEyeROpen = 1 - close;
      p.ParamEyeLOpen = 1 - close ** 1.3;
      p.ParamHeadY = 3 * close;
      p.ParamEarL = .23 * close;
      p.ParamEarR = -.39 * close;

      break;
    }
    case "look":
    case "turn": {
      const turn = action === "turn";

      const gaze = pulse(phase, .12, .39, 1.46, 1.83) - pulse(phase, 2.1, 2.37, 3.06, 3.52);

      const lean = pulse(phase, .34, .78, 1.54, 2.16) - pulse(phase, 2.29, 2.81, 3.22, 4.06);

      p.ParamEarR = .77 * gaze;
      p.ParamEarL = -.53 * gaze;
      p.ParamEyeBallX = gaze;
      p.ParamEyeBallY = -.53 * hold;
      p.ParamAngleX = (turn ? .96 : .45) * lean;
      p.ParamAngleZ = (turn ? 10 : 4) * lean;
      p.ParamHeadX = (turn ? 9 : 4) * lean;
      p.ParamHeadY = (turn ? 2 : -6) * hold;
      p.ParamLiftFR = turn ? 10 * hold : 0;

      break;
    }
    case "tail": {
      p.ParamTail = .28 + .66 * Math.sin(t * 3.86);
      p.ParamTailTip = .29 + .59 * Math.sin(t * 3.86 - 1.12);
      p.ParamAngleZ = -3.7 * p.ParamTail;
      p.ParamEarR = .31 * p.ParamTailTip;

      break;
    }
    case "sit":
    case "rise": {
      const stand = action === "rise" ? hold : 1 - hold;

      const fold = Math.sin(stand * Math.PI);

      p.ParamRun = stand;
      p.ParamAngleX = .71 * stand;
      p.ParamPitch = 6 * fold;
      p.ParamHeadY = 7 * fold;
      p.ParamTail = .8 * fold - .4 * stand;
      p.ParamLiftFR = 11 * fold;
      p.ParamLiftHL = 5 * fold;

      break;
    }
    case "meow":
    case "yawn": {
      const yawn = action === "yawn";

      const call = yawn ? hold : hold * Math.max(0, Math.sin(9.55 * t));

      p.ParamMouthOpenY = call;
      p.ParamEyeLOpen = 1 - (yawn ? 1 : .17) * call;
      p.ParamEyeROpen = p.ParamEyeLOpen;
      p.ParamAngleY = -.36 * call;
      p.ParamHeadY = -7 * energy * call;
      p.ParamEarR = -.67 * call;
      p.ParamEarL = .54 * call;

      break;
    }
    case "carry":
    case "struggle": {
      const sway = action === "struggle" ? hold * Math.sin(13.6 * t) : 0;

      p.ParamJump = -16 + 2 * tip;
      p.ParamAngleZ = 7 * tip + 6 * sway;
      p.ParamLiftFL = 8 + 7 * sway;
      p.ParamLiftFR = 8 - 7 * sway;
      p.ParamStepHL = -12 + 9 * sway;
      p.ParamStepHR = 12 + 9 * sway;
      p.ParamTail = .13 + .44 * tip;
      p.ParamTailTip = .24 - .53 * sway;

      break;
    }
    case "lick":
    case "wash": {
      const wash = action === "wash";

      const rub = Math.cos((wash ? 10 : 6.4) * t);

      p.ParamGroom = hold * (wash ? 1 : .59);
      p.ParamRub = wash ? rub : -.46 + .42 * rub;
      p.ParamHeadY = (wash ? 5 : 13) * hold + 2 * tip;
      p.ParamAngleY = .32 * hold;
      p.ParamAngleZ = wash ? 4 * tip : 6 * hold;
      p.ParamEyeLOpen = 1 - (wash ? 1 : .4) * hold;
      p.ParamEyeROpen = p.ParamEyeLOpen;

      break;
    }
    case "scratch": {
      const rake = hold * Math.sin(t * 16.9);

      p.ParamLiftFR = 36 * hold + 5 * rake;
      p.ParamStepFR = 24 * hold;
      p.ParamTiltFR = 13 * hold;
      p.ParamAngleZ = 13 * hold;
      p.ParamHeadX = 7 * hold;
      p.ParamHeadY = 9 * hold;
      p.ParamEarR = .72 * rake;
      p.ParamEyeROpen = 1 - hold;

      break;
    }
    case "roll": {
      const side = hold * Math.sin(3.16 * t);

      p.ParamRest = 1;
      p.ParamRoll = side;
      p.ParamPitch = 8 * side;
      p.ParamHeadX = 10 * side;
      p.ParamAngleZ = 16 * side;
      p.ParamTail = .83 * side;
      p.ParamLiftFR = 16 * hold;
      p.ParamLiftHR = 11 * hold;
      p.ParamEyeROpen = 1 - hold;
      p.ParamEyeLOpen = p.ParamEyeROpen;

      break;
    }
    case "cuddle": {
      p.ParamSmile = hold;
      p.ParamAngleZ = 13 * tip;
      p.ParamHeadX = 8 * tip;
      p.ParamHeadY = -4 * hold;
      p.ParamEarL = .61 * tip;
      p.ParamLiftFR = 17 * hold;
      p.ParamStepFR = 9 * tip;
      p.ParamTiltFR = 16 * tip;

      break;
    }
    default: {
      return p;
    }
  }

  return p;
}
