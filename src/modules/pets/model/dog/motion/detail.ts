/** 布丁展示垂耳、伸舌和招手动作时的关节细节。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";

/**
 * 从坐姿开始，眼神抢先于肩颈，垂耳在头部之后回落。
 * @param input 动作名称及年龄。
 * @param t 经过的秒数。
 * @param ambient 肩胸呼吸、摇尾与自然吐舌。
 * @returns 试播中的身体参数。
 */
export default function detail(input: IAvatarProps, t: number, ambient: Record<string, number>): Record<string, number> {
  const {
    action, stage
  } = input;

  const beat = t % 3.8;

  const reach = pulse(beat, .17, .91, 2.62, 3.4);

  const power = 1.1 - .105 * stage;

  const swing = Math.sin(5.2 * t);

  const p = {
    ...ambient
  };

  switch (action) {
    case "breathe": {
      p.ParamBreath *= 1.65;
      p.ParamBob = -2 * p.ParamBreath;
      p.ParamHeadY = -2.8 * Math.sin(2.62 * t - .24);
      p.ParamTail *= .21;

      break;
    }
    case "blink": {
      const blink = pulse(beat, .16, .46, .81, 1.22) + pulse(beat, 2.61, 2.77, 2.81, 3.08);

      p.ParamEyeLOpen = 1 - blink;
      p.ParamEyeROpen = 1 - blink ** .88;
      p.ParamHeadY = 3 * blink;

      break;
    }
    case "look":
    case "turn": {
      const glance = pulse(beat, .1, .34, 1.51, 1.84) - pulse(beat, 1.88, 2.17, 2.81, 3.29);

      const lean = pulse(beat, .27, .75, 1.44, 2.1) - pulse(beat, 2.02, 2.6, 2.91, 3.61);

      const back = action === "turn";

      p.ParamAngleX = lean * (back ? 1 : .63);
      p.ParamEyeBallX = glance;
      p.ParamEarL = -.41 * glance;
      p.ParamEarR = .5 * glance;
      p.ParamAngleZ = (back ? -6 : 10) * lean;
      p.ParamHeadX = (back ? 14 : 3) * lean;
      p.ParamPitch = back ? 5 * lean : 0;
      p.ParamTongue *= 1 - Math.abs(lean);

      break;
    }
    case "tail": {

      // 成年犬的尾毛更蓬松，外甩时收住尾根，向内时加快尾尖。
      p.ParamTail = .22 + .71 * Math.sin(8.1 * t);
      p.ParamTailTip = .14 + .67 * power * Math.sin(8.1 * t - .9);
      p.ParamPitch = 2 * p.ParamTail;
      p.ParamSmile = .89;

      break;
    }
    case "sit":
    case "rise": {
      const up = action === "sit" ? 1 - reach : reach;

      p.ParamRun = up;
      p.ParamStepFL = -8 * up;
      p.ParamStepFR = 8 * up;
      p.ParamStepHL = -8 * up;
      p.ParamStepHR = 8 * up;
      p.ParamHeadX = 16 * up;
      p.ParamAngleX = .83 * up;
      p.ParamHeadY = 8 * Math.sin(Math.PI * up);
      p.ParamLiftHR = 34 * Math.sin(Math.PI * up);
      p.ParamLiftFL = 12 * Math.sin(Math.PI * up);

      break;
    }
    case "pretend":
    case "roll": {
      const roll = action === "roll" ? Math.sin(2 * t) * reach : 0;

      const peek = action === "pretend" ? pulse(beat, 1.1, 1.36, 2.28, 2.61) : 0;

      p.ParamRest = 1;
      p.ParamRoll = roll;
      p.ParamHeadY = 74 - 7 * peek;
      p.ParamHeadX = 9 + 13 * roll;
      p.ParamHeadScale = .87;
      p.ParamAngleZ = 7 + 23 * roll;
      p.ParamEyeLOpen = .97 * peek;
      p.ParamEyeROpen = .03 * peek;
      p.ParamEarR = .48 * peek;
      p.ParamTongue = 0;
      p.ParamMouthOpenY = 0;
      p.ParamStepFL = -12;
      p.ParamStepFR = 29;
      p.ParamLiftFR = 16 * Math.abs(roll);

      break;
    }
    case "meow":
    case "yawn": {
      const yawn = action === "yawn";

      const call = yawn ? reach : pulse(beat, .13, .34, .42, .65) + pulse(beat, .76, 1, 1.16, 1.47);

      p.ParamHeadY = -8 * call;
      p.ParamMouthOpenY = .1 + .9 * call;
      p.ParamTongue = (yawn ? .88 : .33) * call;
      p.ParamAngleY = -.53 * call;
      p.ParamEyeLOpen = 1 - (yawn ? call : .26 * call);
      p.ParamEyeROpen = p.ParamEyeLOpen;
      p.ParamEarL = -.56 * call;
      p.ParamEarR = -.64 * call;

      break;
    }
    case "carry":
    case "struggle": {
      const kick = action === "struggle" ? power * reach * Math.sin(13 * t) : 0;

      p.ParamJump = -14 + 2 * swing;
      p.ParamHeadY = 6 + 4 * kick;
      p.ParamAngleZ = 3 * swing + 5 * kick;
      p.ParamLiftFL = 9 + 7 * kick;
      p.ParamLiftFR = 9 - 7 * kick;
      p.ParamStepHL = -12 * kick;
      p.ParamStepHR = -12 * kick;
      p.ParamTail = -.39 * swing;

      break;
    }
    case "cuddle":
    case "nuzzle": {
      p.ParamSmile = reach;
      p.ParamEyeLOpen = 1 - reach;
      p.ParamEyeROpen = 1 - reach;
      p.ParamHeadX = 11 * swing * reach;
      p.ParamAngleZ = 12 * Math.sin(5.2 * t - .31) * reach;
      p.ParamLiftFR = action === "cuddle" ? 38 * reach : 0;
      p.ParamTiltFR = 23 * reach;

      break;
    }
    default: {
      const scratch = action === "scratch";

      const clean = action === "wash";

      const rub = (scratch ? Math.sin(19 * t) : swing) * reach;

      // 前掌在下颌后面，落在面颊轮廓的下沿时才能看清趾尖。
      const stroke = scratch ? 56 : (clean ? 48 : 39);

      p.ParamLiftFL = stroke * reach + 5 * rub;
      p.ParamStepFL = (scratch ? -36 : (clean ? -19 : 14)) * reach;
      p.ParamHeadX = -12 * reach;
      p.ParamAngleY = .54 * reach;
      p.ParamTiltFL = -18 * reach + 7 * rub;
      p.ParamAngleZ = -9 * reach + 2 * rub;
      p.ParamHeadY = (clean ? 6 : 12) * reach;
      p.ParamEarL = scratch ? -.63 * rub : .33 * reach;
      p.ParamEyeLOpen = 1 - reach;
      p.ParamEyeROpen = 1 - reach;
      p.ParamTongue = action === "lick" ? reach * (.5 + .5 * Math.sin(11 * t)) : 0;
    }
  }

  return p;
}
