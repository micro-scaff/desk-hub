/** 小龟缩头、伏甲与伸颈节奏由壳内空间限制，四足始终围绕背甲运动。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import display from "./display";
import feed from "./feed";
import play from "./play";
import crawl from "./crawl";

/**
 * 将小龟的行为意图和展示动作换算为关节采样值。
 * @param input 年龄、姿态、试播动作和桌面路线。
 * @param time 动作内时间，单位为秒。
 * @param local 此物种的呼吸与表情时钟，单位为秒。
 * @returns 本帧的关节与道具参数。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  const {
    action, stage, pose
  } = input;

  const breath = Math.sin((1.8 - .11 * stage) * local);

  const blink = action === "blink" ? pulse(time % 3.92, .11, .55, 1.16, 1.81) : pulse(local % 6.76, 2.32, 2.56, 2.64, 3.01);

  const air = action === "breathe" ? 1.61 : 1;

  const calm = {
    ParamHeadY: -2 * breath * air + 2 * blink,
    ParamBreath: breath * air,
    ParamTail: .25 * Math.sin(2.09 * local),
    ParamEyeLOpen: 1 - blink,
    ParamEyeROpen: 1 - blink ** .91,
    ParamBob: -.66 * breath * air
  };

  switch (pose) {
    case "run": {
      return {
        ...calm,
        ...crawl(input, time)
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
        ...play(input.action && input.reduced ? .42 : time, stage)
      };
    }
    case "pet": {
      const rub = Math.sin(4.31 * time);

      const hide = .5 - .5 * Math.cos(5.1 * time);

      const reach = action === "nuzzle" ? pulse(time % 3.86, .46, 1.19, 2.44, 3.53) : 0;

      return {
        ...calm,
        ParamHeadX: -9 - 7 * hide + 24 * reach,
        ParamHeadY: 16 + 19 * hide - 18 * reach,
        ParamHeadScale: .96 - .14 * hide,
        ParamAngleX: .41 * reach,
        ParamAngleZ: 6 - 17 * hide + 11 * reach,
        ParamAngleY: -.23,
        ParamSmile: 1,
        ParamTail: .48 * rub
      };
    }
    case "rest": {
      const sleep = Math.sin(1.34 * time);

      const peek = action === "pretend" ? pulse(time % 5.07, 1.03, 1.76, 2.61, 3.7) : 0;

      return {
        ParamBreath: .8 * sleep,
        ParamRest: 1 - .65 * peek,
        ParamHeadX: -9 + 13 * peek,
        ParamHeadY: 68 + sleep * 1.6 - 29 * peek,
        ParamHeadScale: .52 + .26 * peek,
        ParamAngleZ: -5 + sleep * 2,
        ParamTail: sleep * .11,
        ParamEyeLOpen: .92 * peek,
        ParamEyeROpen: 0,
        ParamEyeBallX: -.67 * peek
      };
    }
    case "stretch": {
      const lift = pulse(time % 4.39, .19, 1.58, 2.17, 3.92);

      return {
        ...calm,
        ParamStretch: 1,
        ParamReach: lift,
        ParamAngleZ: -14 * lift,
        ParamHeadScale: .91,
        ParamHeadX: 8 + 5 * lift,
        ParamHeadY: -27 * lift,
        ParamAngleY: -.49 * lift,
        ParamPitch: -5 * lift,
        ParamMouthOpenY: .8 * lift,
        ParamEyeLOpen: 1 - lift,
        ParamEyeROpen: 1 - lift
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
