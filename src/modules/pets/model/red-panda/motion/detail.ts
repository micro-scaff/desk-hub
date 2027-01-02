/** 小熊猫从环尾后抬起手掌，配合转头与咀嚼。 */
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

  const b = t % 4.59;

  const up = pulse(b, .32, 1.22, 2.87, 4.1);

  const shift = up * Math.sin(3.75 * t);

  const weight = .87 + .13 * stage;

  switch (action) {
    case "breathe": {
      p.ParamBreath *= 1.65;
      p.ParamHeadY *= 2.33;
      p.ParamBob = -weight * 1.91 * p.ParamBreath;
      p.ParamTailTip *= .54;

      break;
    }
    case "blink": {
      const shut = pulse(b, .22, .59, 1, 1.52) + pulse(b, 2.55, 2.76, 2.89, 3.23);

      p.ParamEyeLOpen = 1 - shut;
      p.ParamEyeROpen = 1 - shut ** 1.12;
      p.ParamHeadY = 3.2 * shut;
      p.ParamEarL = -.32 * shut;

      break;
    }
    case "turn":
    case "look": {
      const see = pulse(b, .19, .53, 1.47, 1.95) - pulse(b, 2.21, 2.54, 3.42, 3.77);

      const turn = pulse(b, .43, .91, 1.86, 2.46) - pulse(b, 2.47, 3.07, 3.59, 4.22);

      const pivot = action === "turn";

      p.ParamEyeBallX = see;
      p.ParamAngleX = (pivot ? .91 : .52) * turn;
      p.ParamHeadX = (pivot ? 12 : 4) * turn;
      p.ParamAngleZ = (pivot ? -5 : 8) * turn;
      p.ParamEarL = -.27 * see;
      p.ParamTail = pivot ? -.78 * turn : p.ParamTail;
      p.ParamShift = (pivot ? 4 : 1) * turn;

      break;
    }
    case "tail": {
      p.ParamTail = Math.sin(2.17 * t);
      p.ParamTailTip = .96 * Math.sin(2.17 * t - 1.36);
      p.ParamShift = -3 * p.ParamTail;
      p.ParamHeadX = -2 * p.ParamTailTip;

      break;
    }
    case "sit":
    case "rise": {
      const stand = action === "rise" ? up : 1 - up;

      const sink = Math.sin(Math.PI * stand);

      p.ParamRun = stand;
      p.ParamStepFL = -9 * stand;
      p.ParamStepFR = 9 * stand;
      p.ParamStepHL = -9 * stand;
      p.ParamStepHR = 9 * stand;
      p.ParamAngleX = .87 * stand;
      p.ParamHeadY = 6 * sink;
      p.ParamBob = 3.7 * weight * sink;
      p.ParamPitch = 4 * sink;

      break;
    }
    case "meow":
    case "yawn": {
      const sigh = action === "yawn";

      const open = sigh ? pulse(b, .61, 1.59, 1.84, 2.56) : pulse(b, .4, .71, .78, 1.13) + pulse(b, 1.36, 1.67, 1.81, 2.15);

      p.ParamMouthOpenY = open;
      p.ParamAngleY = -.45 * open;
      p.ParamHeadY = -6 * open;
      p.ParamEarL = .38 * open;
      p.ParamEarR = .47 * open;
      p.ParamEyeLOpen = 1 - (sigh ? 1 : .32) * open;
      p.ParamEyeROpen = p.ParamEyeLOpen;
      p.ParamBob = sigh ? 2 * up : -2 * open;

      break;
    }
    case "carry":
    case "struggle": {
      const kick = action === "struggle" ? up * Math.sin(9.8 * t) : 0;

      p.ParamJump = -11 + 2 * shift;
      p.ParamRaise = .24 + .1 * kick;
      p.ParamLiftHL = 9 + 7 * kick;
      p.ParamLiftHR = 9 - 7 * kick;
      p.ParamTail = -.62 * shift;
      p.ParamAngleZ = 4 * kick + 4 * shift;

      break;
    }
    case "cuddle": {
      p.ParamRaise = up;
      p.ParamSmile = up;
      p.ParamMouthOpenY = .65 * up;
      p.ParamHeadY = -3 * up;
      p.ParamAngleZ = 6 * shift;
      p.ParamEarR = .34 * up;

      break;
    }
    case "roll": {
      p.ParamRest = 1;
      p.ParamRoll = shift;
      p.ParamPitch = -7 * shift;
      p.ParamHeadX = 6 * shift;
      p.ParamAngleZ = 12 * shift;
      p.ParamLiftFL = 9 * Math.max(0, shift);
      p.ParamLiftFR = 11 * Math.max(0, -shift);
      p.ParamEyeLOpen = 1 - up;
      p.ParamEyeROpen = 1 - up;

      break;
    }
    default: {
      const scratch = action === "scratch";

      const rub = up * Math.sin((scratch ? 12 : 6.9) * t);

      p.ParamEyeLOpen = 1 - up;
      p.ParamEyeROpen = 1 - (action === "lick" ? .42 : 1) * up;
      p.ParamHeadY = (action === "wash" ? 11 : 21) * up;
      p.ParamHeadX = -6 * up;
      p.ParamLiftFL = (action === "wash" ? 69 : 50) * up + 4 * rub;
      p.ParamStepFL = (scratch ? -21 : 5) * up;
      p.ParamAngleZ = -11 * up + 3 * rub;
      p.ParamEarL = -.41 * rub;
      p.ParamSniff = 1.17 * rub;
    }
  }

  return p;
}
