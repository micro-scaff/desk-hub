/** 云朵的蓬尾平衡、起跳着地、侧卧休息与理毛。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import feed from "./feed";
import play from "./play";
import stride from "./stride";
import display from "./display";

/**
 * 尾根随骨盆摆动，尾尖和大耳再缓慢回弹。
 * @param input 角色、成长阶段和动作意图。
 * @param time 动作时钟，单位为秒。
 * @param local 经过物种节奏校正的呼吸时钟。
 * @returns 当前姿势控制的关节值。
 */
function pose(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const {
    action, stage
  } = input;

  const wave = 2 * Math.PI * local;

  const breath = Math.sin(wave / 3.13);

  const swing = .49 * wave;

  const sniff = Math.sin(2.61 * wave) * (.67 + .29 * Math.sin(swing));

  const blink = pulse(local % 4.6, 3.17, 3.31, 3.48, 3.76);

  const base = {
    ParamBreath: breath,
    ParamHeadY: -2 * breath,
    ParamNose: sniff,
    ParamEyeLOpen: 1 - blink,
    ParamEyeROpen: 1 - blink ** .85,
    ParamTail: .57 * Math.sin(swing),
    ParamTailTip: .45 * Math.sin(swing - .84),
    ParamEarL: .23 * Math.sin(swing - .18),
    ParamEarR: -.16 * breath
  };

  switch (input.pose) {
    case "run": {
      return {
        ...base,
        ...stride(input, time)
      };
    }
    case "feed": {
      return {
        ...base,
        ...feed(time, stage)
      };
    }
    case "play": {
      return {
        ...base,
        ...play(stage, time)
      };
    }
    case "pet": {
      const press = Math.sin(time * 2.65) ** 2;

      const rub = action === "nuzzle" ? Math.sin(4.68 * time) : 0;

      return {
        ...base,
        ParamHeadX: 8 * rub,
        ParamHeadY: 6 * press,
        ParamAngleZ: 11 * rub - 3 * press,
        ParamAngleY: -.36,
        ParamAngleX: .55 * rub,
        ParamEarL: .54 * press - .31 * rub,
        ParamEarR: .63 * press + .32 * rub,
        ParamTail: .72 * Math.sin(swing - .59),
        ParamPuff: .22 * press
      };
    }
    case "rest": {
      const rest = Math.sin(1.61 * local);

      const peek = action === "pretend" ? pulse(time % 4.23, 1.1, 1.42, 2.28, 2.69) : 0;

      const sway = pulse(time % 13, 1.43, 3.16, 8.2, 11.8);

      return {
        ParamRest: 1,
        ParamRoll: sway,
        ParamBreath: rest,
        ParamHeadX: 6 * sway,
        ParamHeadY: 1.7 * rest - 5 * peek,
        ParamAngleZ: 8 + 8 * sway,
        ParamEyeLOpen: 0,
        ParamEyeROpen: .91 * peek,
        ParamNose: .26 * sniff,
        ParamTail: .21 * rest,
        ParamTailTip: .38 * peek,
        ParamEarR: .56 * peek - .33 * sway
      };
    }
    case "stretch": {
      const t = time % 3.97;

      const front = pulse(t, .06, .6, 2.79, 3.43);

      const other = pulse(t, .58, 1.08, 2.32, 2.8);

      const reach = pulse(t, .61, 1.47, 2.17, 3.18);

      return {
        ...base,
        ParamStretch: 1,
        ParamPitch: 9 + 9 * reach,
        ParamHeadX: 7 * reach,
        ParamHeadY: 13 * reach,
        ParamAngleX: .55,
        ParamAngleY: .37,
        ParamAngleZ: 3 + 5 * reach,
        ParamStepFL: 36 * front,
        ParamStepFR: 32 * other,
        ParamLiftFL: 9 * Math.sin(Math.PI * front),
        ParamLiftFR: 7 * Math.sin(Math.PI * other),
        ParamEyeLOpen: 1 - reach,
        ParamEyeROpen: 1 - reach,
        ParamTail: .32 + .53 * reach,
        ParamTailTip: -.61 * front
      };
    }
    default: {
      if (action && action !== "idle") {
        return {
          ...base,
          ...display(input, time)
        };
      }

      const t = local % 9;

      const groom = pulse(t, 3.92, 4.56, 4.8, 5.38);

      const look = pulse(t, .66, 1.37, 2.43, 2.89) - .84 * pulse(t, 5.86, 6.25, 6.71, 7.35);

      return {
        ...base,
        ParamGroom: groom,
        ParamRub: .5 + .5 * Math.cos(wave * 2.41),
        ParamHeadX: (3.87 - .49 * stage) * look,
        ParamHeadY: base.ParamHeadY + 4 * groom,
        ParamEyeLOpen: (1 - blink) * (1 - groom),
        ParamEyeROpen: (1 - blink) * (1 - groom),
        ParamEyeBallX: look,
        ParamEyeBallY: .61 * groom,
        ParamAngleX: .62 * look,
        ParamAngleZ: 4 * look + 2 * Math.sin(swing),
        ParamAngleY: .33 * groom
      };
    }
  }
}

/**
 * 成年龙猫的蓬尾更宽，迈步时向背部收起尾尖，给尾毛回弹留出余量。
 * @param input 角色与动作意图。
 * @param time 主动作时钟，单位为秒。
 * @param local 经过物种节奏校正的呼吸时钟。
 * @returns 校正尾根与尾尖活动范围的姿势。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const frame = pose(input, time, local);

  if (input.stage === 2) {
    const side = frame.ParamRun || frame.ParamStretch || 0;

    const tail = frame.ParamTail;

    const tip = frame.ParamTailTip;

    frame.ParamTail = side * .43 + (tail < 0 ? .54 : .83) * tail;
    frame.ParamTailTip = side * .74 + (tip < 0 ? .47 : .65) * tip;
  }

  return frame;
}
