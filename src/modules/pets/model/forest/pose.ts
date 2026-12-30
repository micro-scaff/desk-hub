import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";

import type TPetDefinition from "../../species/TPetDefinition";
import feed from "./feed";
import play from "./play";
import stride from "./stride";

/**
 * 生成林地伙伴七种姿态的权重，保留各自的呼吸、嗅闻和耳廓节奏。
 * @param input 角色、场景及动作。
 * @param time 当前动作的有效秒数。
 * @param pet 当前骨架的造型和动作配置。
 * @param local 按待机节奏计算的呼吸和尾巴时钟。
 * @returns 未与上一个动作混合的骨架参数。
 */
export default function pose(input: IAvatarProps, time: number, pet: TPetDefinition<"forest">, local: number): Record<string, number> {
  const panda = pet.anatomy === "red-panda";

  const ferret = pet.anatomy === "ferret";

  const beat = 2 * Math.PI * time;

  const m = poseFrame(input.pose, time);

  const sway = Math.sin(2.61 * local);

  const breath = Math.sin(local * 2.14);

  const ambient = {
    ParamEyeLOpen: m.open,
    ParamEyeROpen: poseFrame("idle", time + .026).open,
    ParamBreath: breath,
    ParamHeadY: -1.4 * breath,
    ParamSniff: Math.sin(local * 16) * (ferret ? 1 : .39),
    ParamTail: .58 * sway,
    ParamTailTip: .69 * Math.sin(2.61 * local - .57)
  };

  switch (input.pose) {
    case "run": {
      return {
        ...ambient,
        ...stride(input, time, pet.motion)
      };
    }
    case "rest": {
      return {
        ...ambient,
        ParamRest: 1,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0,
        ParamHeadX: 7 * m.roll,
        ParamHeadY: 2 * m.breathe + 4 * Math.abs(m.roll),
        ParamAngleZ: 6 * m.roll,
        ParamEarL: 3 * m.ear,
        ParamEarR: .11 * m.breathe,
        ParamTailTip: .5 * m.breathe + .4 * m.roll,
        ParamSniff: .25 * m.breathe
      };
    }
    case "stretch": {
      const stretch = .5 - .5 * Math.cos(beat / 3);

      return {
        ...ambient,
        ParamStretch: 1,
        ParamStepFR: 24 * stretch,
        ParamStepFL: 24 * stretch,
        ParamHeadX: 10 * stretch,
        ParamHeadY: 34 * stretch,
        ParamArch: ferret ? 1 - stretch : 0,
        ParamPitch: 8 + 8 * stretch,
        ParamAngleX: .58,
        ParamAngleY: .35,
        ParamMouthOpenY: stretch,
        ParamEyeROpen: 0,
        ParamEarL: -.44 * stretch,
        ParamEarR: -.38 * stretch
      };
    }
    case "play": {
      return {
        ...ambient,
        ParamPlay: 1,
        ...play(pet.motion.play, time)
      };
    }
    case "feed": {
      return {
        ...ambient,
        ParamFeed: 1,
        ...feed(pet.motion.feed, time)
      };
    }
    case "pet": {
      return {
        ...ambient,
        ParamHeadX: 9 * m.nuzzle,
        ParamHeadY: 4 + 4 * Math.cos(5.6 * time),
        ParamAngleX: .45 * m.nuzzle,
        ParamAngleY: -.29,
        ParamAngleZ: 10 * m.nuzzle,
        ParamEarL: .64 - .21 * m.nuzzle,
        ParamEarR: .55 + .27 * m.nuzzle
      };
    }
    default: {
      const look = poseFrame("idle", Math.max(0, local - .19)).gaze;

      const raise = panda ? Math.max(0, 1 - ((local % 8 - 4.4) / .94) ** 4) ** 2 : 0;

      const sniff = ferret ? Math.max(0, 1 - ((local % 8 - 4.4) / .9) ** 2) ** 2 : 0;

      return {
        ...ambient,
        ParamRaise: raise,
        ParamAngleX: .61 * look,
        ParamAngleZ: 4 * look + sway * 1.7,
        ParamAngleY: .12 * breath + .41 * sniff,
        ParamHeadX: 2 * look,
        ParamHeadY: ambient.ParamHeadY + 15 * sniff - 3 * raise,
        ParamEyeBallX: m.gaze,
        ParamEyeBallY: .56 * sniff,
        ParamEarL: 4 * m.ear + .07 * sway,
        ParamEarR: -.13 * breath + .11 * look,
        ParamSmile: raise,
        ParamMouthOpenY: .72 * raise
      };
    }
  }
}
