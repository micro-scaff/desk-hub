/** 松鼠的蓬尾轻摆、颊囊咀嚼和抛接。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import detail from "./detail";
import feed from "./feed";
import play from "./play";
import stride from "./stride";

/**
 * 甩尾平衡身体，双掌理毛时鼻尖先下探。
 * @param input 预览动作、物种年龄与路线。
 * @param time 单次动作经过的秒数。
 * @param local 耳尾、呼吸和视线对应的物种时钟。
 * @returns 送入本物种骨架的姿态参数。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const beat = time * Math.PI * 2;

  const sniff = Math.sin(beat * 3.7) * (.62 + .38 * Math.sin(beat / 2));

  const breathe = Math.sin(local * 2.2);

  const base = {
    ParamTail: (.69 - .08 * input.stage) * Math.sin(local * 3),
    ParamTailTip: .57 * Math.sin(local * 3 - .85),
    ParamNose: sniff,
    ParamHeadY: -2 * breathe,
    ParamBreath: breathe,
    ParamEyeLOpen: 1 - pulse(local % 4.25, 3.64, 3.75, 3.81, 3.98),
    ParamEyeROpen: 1 - pulse(local % 4.25, 3.62, 3.73, 3.79, 3.96)
  };

  switch (input.pose) {
    case "run": {
      return {
        ...base,
        ...stride(input, time)
      };
    }
    case "play": {
      return {
        ...base,
        ...play(time)
      };
    }
    case "feed": {
      return {
        ...base,
        ...feed(time)
      };
    }
    case "rest": {
      const roll = pulse(time % 11, 2.1, 3.4, 7.5, 9.4);

      const peek = input.action === "pretend" ? pulse(time % 3.9, 1.05, 1.42, 2.1, 2.46) : 0;

      return {
        ...base,
        ParamRest: 1,
        ParamRoll: roll,
        ParamHeadY: 1.8 * breathe - 6 * peek,
        ParamHeadX: 5 * roll,
        ParamAngleZ: 7 + 10 * roll,
        ParamAngleY: .24,
        ParamTail: breathe * .24,
        ParamTailTip: breathe * .15,
        ParamNose: .17 * sniff,
        ParamEarL: .21 * roll,
        ParamEarR: -.16 * roll + .51 * peek,
        ParamEyeLOpen: .1 * peek,
        ParamEyeROpen: peek
      };
    }
    case "pet": {
      const rub = Math.sin(time * 5.6 + .7);

      const cheek = input.action === "nuzzle";

      return {
        ...base,
        ParamHeadX: (cheek ? 13 : 9) * rub,
        ParamHeadY: 6 + 5 * Math.cos(time * 5.6),
        ParamAngleZ: 9 * rub,
        ParamAngleX: .34 * rub,
        ParamAngleY: -.16,
        ParamEarL: .56 - .21 * rub,
        ParamEarR: .44 + .27 * rub,
        ParamPuff: cheek ? .87 : .29,
        ParamSmile: 1,
        ParamLiftFL: cheek ? 9 + 6 * rub : 0
      };
    }
    case "stretch": {
      const reach = .5 - .5 * Math.cos(beat / 3);

      return {
        ...base,
        ParamStretch: 1,
        ParamHeadY: 20 * reach,
        ParamHeadX: 9 * reach,
        ParamAngleX: .54,
        ParamAngleY: .31,
        ParamAngleZ: 5 + 6 * reach,
        ParamPitch: 8 + 11 * reach,
        ParamReach: reach,
        ParamStepFL: 34 * reach,
        ParamStepFR: 30 * reach,
        ParamEarL: .2 * reach,
        ParamEarR: .33 * reach,
        ParamTail: .28 + .45 * reach,
        ParamMouthOpenY: reach,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0
      };
    }
    default: {
      if (input.action && input.action !== "idle") {
        return detail(input, time, base);
      }

      const see = pulse(local % 9, .98, 1.36, 2.39, 2.84) - pulse(local % 9, 5.6, 5.93, 6.57, 6.92);

      const look = pulse(local % 9, 1.16, 1.57, 2.52, 3.11) - pulse(local % 9, 5.8, 6.18, 6.7, 7.16);

      const groom = Math.max(0, 1 - ((time % 9 - 4.55) / .81) ** 2) ** 2;

      return {
        ...base,
        ParamGroom: groom,
        ParamRub: Math.cos(beat * 2.85),
        ParamHeadX: 4 * look,
        ParamHeadY: base.ParamHeadY + 7 * groom,
        ParamAngleX: look * .62,
        ParamAngleY: .13 * breathe + .23 * groom,
        ParamAngleZ: look * 3.7 + 1.9 * base.ParamTail,
        ParamEyeLOpen: base.ParamEyeLOpen * (1 - groom),
        ParamEyeROpen: base.ParamEyeROpen * (1 - groom),
        ParamEyeBallX: see,
        ParamEarL: .39 * see + .13 * base.ParamTail,
        ParamEarR: .32 * look - .12 * breathe,
        ParamPuff: .15 * sniff
      };
    }
  }
}
