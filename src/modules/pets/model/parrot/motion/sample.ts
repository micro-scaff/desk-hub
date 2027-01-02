/** 鹦鹉以羽冠传达情绪，先侧目再偏头，准备起飞时才展开主翼。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import display from "./display";
import feed from "./feed";
import play from "./play";
import flight from "./flight";

/**
 * 将鹦鹉的行为意图和展示动作换算为关节采样值。
 * @param input 年龄、姿态、试播动作和桌面路线。
 * @param time 动作内时间，单位为秒。
 * @param local 此物种的呼吸与表情时钟，单位为秒。
 * @returns 本帧的关节与道具参数。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const {
    action, stage, pose
  } = input;

  const beat = Math.PI * 2 * time;

  const breath = Math.sin(2 * Math.PI * local / (2.15 + .19 * stage));

  const slow = action === "blink";

  const close = slow ? pulse(time % 3, .24, .52, .93, 1.37) : pulse(local % 5.3, 2.63, 2.74, 2.81, 2.97);

  const air = action === "breathe" ? 1.48 : 1;

  const calm = {
    ParamBreath: air * breath,
    ParamEyeLOpen: 1 - close,
    ParamEyeROpen: 1 - close ** .87,
    ParamTail: Math.sin(2.29 * local) * .45,
    ParamHeadY: -breath * 1.7 * air + 3 * close,
    ParamWing: (air - 1) * (9 + 7 * breath),
    ParamPlume: Math.sin(2.04 * local) * .29 - .45 * close
  };

  switch (pose) {
    case "run": {
      return {
        ...calm,
        ...flight(input, action === "run" && input.reduced ? .045 : time)
      };
    }
    case "feed": {
      return {
        ...calm,
        ...feed(time, stage)
      };
    }
    case "play": {
      return {
        ...calm,
        ...play(input.action && input.reduced ? .27 : time)
      };
    }
    case "rest": {
      const tuck = Math.sin(beat / 4.2);

      const peek = action === "pretend" ? pulse(time % 4.36, 1.23, 1.54, 2.18, 2.84) : 0;

      return {
        ParamRest: 1,
        ParamBreath: .65 * tuck,
        ParamTail: .17 * tuck,
        ParamAngleZ: -21 + tuck * 2 + 14 * peek,
        ParamAngleX: -.57 + .9 * peek,
        ParamAngleY: .53 - .48 * peek,
        ParamHeadX: -11 + 6 * peek,
        ParamHeadY: 46 + tuck * 2 - 13 * peek,
        ParamHeadScale: .94,
        ParamPlume: -.92 + peek,
        ParamWing: -3,

        // 成长和成年鹦鹉采用侧面原画，只有近侧的左眼可见。
        ParamEyeLOpen: stage === 0 ? 0 : .93 * peek,
        ParamEyeROpen: stage === 0 ? .93 * peek : 0,
        ParamEyeBallX: .75 * peek
      };
    }
    case "pet": {
      const rub = Math.sin(4.52 * time + .7);

      const lean = action === "nuzzle" ? pulse(time % 2.85, 0, .56, 1.48, 2.66) : 0;

      return {
        ...calm,
        ParamHeadX: rub * 8 - 10 * lean,
        ParamHeadY: 10 + rub * 4 - 11 * lean,
        ParamAngleY: -.28,
        ParamAngleX: rub * .52 - .4 * lean,
        ParamAngleZ: -7 + 10 * rub + 14 * lean,
        ParamPlume: rub * .9,
        ParamMouthOpenY: .43 + .36 * rub,
        ParamWing: 9 - 5 * rub + 9 * lean,
        ParamSmile: 1
      };
    }
    case "stretch": {
      const open = pulse(time % 3.65, .24, 1.32, 1.94, 3.22);

      return {
        ...calm,
        ParamStretch: 1,
        ParamHeadY: 4 - open * 5,
        ParamAngleZ: 12 * open,
        ParamAngleY: -.41 * open,
        ParamEyeLOpen: 1 - open,
        ParamEyeROpen: 1 - open,
        ParamWing: 16 + (92 - 3 * stage) * open,
        ParamFan: .58 * open,
        ParamTail: open,
        ParamMouthOpenY: .87 * open
      };
    }
    default: {
      return {
        ...calm,
        ...display(input, time)
      };
    }
  }
}
