/** 雪貂在观察、玩闹和理毛时的柔腰动作。 */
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

  const beat = t % 3.35;

  const up = pulse(beat, .21, .68, 2.17, 3.07);

  const twist = Math.sin(5.4 * t) * up;

  const flex = 1.12 - .12 * stage;

  switch (action) {
    case "breathe": {
      p.ParamArch = .18 + .15 * p.ParamBreath;
      p.ParamBob = -2.2 * p.ParamBreath;
      p.ParamHeadY *= 2.8;

      break;
    }
    case "blink": {
      const close = pulse(beat, .21, .4, .56, .87) + pulse(beat, 1.86, 2.23, 2.51, 2.98);

      p.ParamEyeLOpen = 1 - close;
      p.ParamEyeROpen = 1 - close ** 1.15;
      p.ParamEarL = -.36 * close;
      p.ParamHeadY = 4 * close;

      break;
    }
    case "turn":
    case "look": {
      const eye = pulse(beat, .08, .32, 1.25, 1.67) - pulse(beat, 1.74, 1.96, 2.54, 2.88);

      const lean = pulse(beat, .21, .68, 1.31, 1.87) - pulse(beat, 1.93, 2.39, 2.63, 3.23);

      const turn = action === "turn";

      p.ParamEyeBallX = eye;
      p.ParamAngleX = (turn ? 1 : .52) * lean;
      p.ParamHeadX = (turn ? 15 : 4) * lean;
      p.ParamHeadY = turn ? 4 * Math.abs(lean) : 12 * up;
      p.ParamArch = (turn ? .44 : .12) * up;
      p.ParamShift = turn ? -3 * lean : 0;
      p.ParamEarR = -.32 * eye;

      break;
    }
    case "tail": {
      p.ParamTail = .92 * Math.sin(5.87 * t);
      p.ParamTailTip = Math.sin(5.87 * t - 1.1);
      p.ParamFlex = .61 * p.ParamTail;
      p.ParamArch = .34;

      break;
    }
    case "sit":
    case "rise": {
      const stand = action === "rise" ? up : 1 - up;

      p.ParamRun = stand;
      p.ParamHeadY = 9 * stand;
      p.ParamAngleX = .77 * stand;
      p.ParamArch = .65 * Math.sin(stand * Math.PI);
      p.ParamLiftFL = 11 * Math.sin(stand * Math.PI);

      break;
    }
    case "meow":
    case "yawn": {
      const stretch = action === "yawn";

      const open = stretch ? up : Math.max(0, twist);

      p.ParamMouthOpenY = open;
      p.ParamHeadY = -7 * flex * open;
      p.ParamAngleY = -.32 * open;
      p.ParamEyeLOpen = 1 - (stretch ? 1 : .39) * open;
      p.ParamEyeROpen = p.ParamEyeLOpen;
      p.ParamEarR = -.39 * open;
      p.ParamTail = .42 * twist;

      break;
    }
    case "carry":
    case "struggle": {
      const resist = action === "struggle" ? Math.sin(14.2 * t) * up : 0;

      p.ParamJump = -17 + 2.4 * twist;
      p.ParamAngleZ = 5 * twist + 7 * resist;
      p.ParamArch = .21 + .21 * resist;
      p.ParamLiftFL = 9 + 7 * resist;
      p.ParamLiftFR = 9 - 7 * resist;
      p.ParamStepHL = 9 * resist;
      p.ParamStepHR = 9 * resist;
      p.ParamTail = -twist;

      break;
    }
    case "cuddle": {
      p.ParamHeadX = 8 * twist;
      p.ParamHeadY = -4 * up;
      p.ParamAngleZ = 12 * twist;
      p.ParamSmile = up;
      p.ParamLiftFR = 43 * up;
      p.ParamTiltFR = 18 * up;
      p.ParamStepFR = 11 * twist;

      break;
    }
    case "roll": {
      p.ParamRest = 1;
      p.ParamRoll = twist;
      p.ParamAngleZ = 17 * twist;
      p.ParamHeadX = 13 * twist;
      p.ParamPitch = -9 * twist;
      p.ParamArch = .41 * up;
      p.ParamLiftFR = 13 * up;
      p.ParamLiftHL = 8 * up;
      p.ParamEyeROpen = 1 - up;
      p.ParamEyeLOpen = 1 - up;

      break;
    }
    default: {
      const scratch = action === "scratch";

      const wash = action === "wash";

      const rub = up * Math.sin((scratch ? 17.7 : 9.2) * t);

      p.ParamLiftFL = (wash ? 72 : 52) * up + 5 * rub;
      p.ParamStepFL = (scratch ? -24 : 4) * up;
      p.ParamHeadX = -8 * up;
      p.ParamHeadY = 19 * up + 3 * rub;
      p.ParamAngleZ = -8 * up;
      p.ParamEarL = -.62 * rub;
      p.ParamArch = .21 * up;
      p.ParamEyeLOpen = 1 - up;
      p.ParamEyeROpen = 1 - (action === "lick" ? .46 : 1) * up;
    }
  }

  return p;
}
