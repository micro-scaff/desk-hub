/** 狐狸探耳、藏鼻、长尾扫动及梳毛的试播姿态。 */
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

  const b = t % 4.14;

  const lean = pulse(b, .19, .92, 2.42, 3.67);

  const beat = Math.sin(4.1 * t) * lean;

  const scale = 1.1 - .09 * stage;

  switch (action) {
    case "breathe": {
      p.ParamBreath *= 1.53;
      p.ParamHeadY = -3.23 * Math.sin(2.03 * t - .25);
      p.ParamBob = -1.38 * p.ParamBreath;
      p.ParamTail *= .3;

      break;
    }
    case "blink": {
      const blink = pulse(b, .18, .57, .9, 1.37) + pulse(b, 2.51, 2.64, 2.73, 2.94);

      p.ParamEyeLOpen = 1 - blink;
      p.ParamEyeROpen = 1 - blink ** .92;
      p.ParamEarR = .29 * blink;
      p.ParamAngleZ = -3 * blink;

      break;
    }
    case "turn":
    case "look": {
      const ear = pulse(b, .02, .31, 1.11, 1.81) - pulse(b, 1.71, 2.1, 2.95, 3.54);

      const see = pulse(b, .14, .46, 1.18, 1.94) - pulse(b, 1.83, 2.26, 3.1, 3.71);

      const follow = pulse(b, .34, .8, 1.32, 2.07) - pulse(b, 2.03, 2.67, 3.37, 3.98);

      const pivot = action === "turn";

      p.ParamEarL = -.61 * ear;
      p.ParamEarR = .47 * ear;
      p.ParamEyeBallX = see;
      p.ParamHeadX = follow * (pivot ? 13 : 4);
      p.ParamAngleZ = (pivot ? -8 : 6) * follow;
      p.ParamAngleX = (pivot ? 1 : .53) * follow;
      p.ParamShift = pivot ? -1.5 * follow : 0;

      // 回头时让蓬尾往身后收，留出两侧的转身空间。
      p.ParamTail += pivot ? .26 * Math.abs(follow) : 0;
      p.ParamTailTip += pivot ? .39 * Math.abs(follow) : 0;

      break;
    }
    case "tail": {
      p.ParamTail = .11 + .79 * scale * Math.sin(2.87 * t);
      p.ParamTailTip = .17 + .77 * Math.sin(2.87 * t - .93);
      p.ParamAngleZ = -2.8 * p.ParamTail;
      p.ParamEyeBallX = -.46 * p.ParamTailTip;

      break;
    }
    case "sit":
    case "rise": {
      const ready = action === "rise" ? lean : 1 - lean;

      p.ParamRun = ready;
      p.ParamStepFL = -9 * ready;
      p.ParamStepFR = 9 * ready;
      p.ParamStepHL = -9 * ready;
      p.ParamStepHR = 9 * ready;
      p.ParamAngleX = .96 * ready;
      p.ParamHeadY = 5 * Math.sin(Math.PI * ready);
      p.ParamEarR = -.36 * ready;
      p.ParamPitch = 4 * Math.sin(Math.PI * ready);

      break;
    }
    case "meow":
    case "yawn": {
      const yawn = action === "yawn";

      const call = yawn ? pulse(b, .51, 1.18, 1.51, 2.11) : pulse(b, .16, .52, .83, 1.2) + pulse(b, 1.62, 1.92, 2.17, 2.56);

      p.ParamMouthOpenY = call;
      p.ParamHeadY = -7 * call;
      p.ParamTongue = call * (yawn ? .62 : .23);
      p.ParamAngleY = -.64 * call;
      p.ParamEarL = .59 * call;
      p.ParamEarR = .44 * call;
      p.ParamEyeLOpen = 1 - (yawn ? 1 : .42) * call;
      p.ParamEyeROpen = p.ParamEyeLOpen;

      break;
    }
    case "carry":
    case "struggle": {
      const push = action === "struggle" ? Math.sin(11.4 * t) * lean : 0;

      p.ParamJump = -12 + 2 * beat;
      p.ParamHeadY = 5 + 3 * push;
      p.ParamAngleZ = 3 * beat + 4 * push;
      p.ParamLiftFL = 11 + 9 * push;
      p.ParamLiftFR = 11 - 9 * push;
      p.ParamStepHR = -10 * push;
      p.ParamStepHL = -10 * push;
      p.ParamTail = .72 * Math.sin(4.1 * t - .72);

      break;
    }
    case "cuddle": {
      p.ParamHeadX = 10 * beat;
      p.ParamHeadY = -6 * lean;
      p.ParamEyeLOpen = 1 - lean;
      p.ParamEyeROpen = 1 - lean;
      p.ParamAngleZ = 9 * beat;
      p.ParamSmile = lean;
      p.ParamLiftFL = 36 * lean;
      p.ParamTiltFL = -17 * lean;

      break;
    }
    case "roll": {
      p.ParamRest = 1;
      p.ParamRoll = beat;
      p.ParamHeadX = 9 * beat;
      p.ParamHeadY = 3 * lean;
      p.ParamAngleZ = 11 * beat;
      p.ParamPitch = -6 * beat;
      p.ParamLiftFL = 17 * Math.max(0, beat);
      p.ParamLiftFR = 14 * Math.max(0, -beat);
      p.ParamEyeLOpen = 1 - lean;
      p.ParamEyeROpen = 1 - lean;

      break;
    }
    default: {
      const scratch = action === "scratch";

      const rub = Math.sin((scratch ? 16.4 : 8.6) * t) * lean;

      p.ParamLiftFR = (action === "wash" ? 68 : 53) * lean + 6 * rub;
      p.ParamStepFR = (scratch ? 23 : -5) * lean;
      p.ParamTiltFR = 19 * lean;
      p.ParamHeadX = 6 * lean;
      p.ParamHeadY = 18 * lean + 2.2 * rub;
      p.ParamAngleZ = 8 * lean;
      p.ParamEarR = .44 * rub;
      p.ParamEyeLOpen = 1 - lean;
      p.ParamEyeROpen = 1 - lean;
      p.ParamTongue = action === "lick" ? .44 * (lean + rub) : 0;
      p.ParamMouthOpenY = p.ParamTongue * .56;
    }
  }

  return p;
}
