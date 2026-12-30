import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";

import type TPetDefinition from "../../species/TPetDefinition";
import feed from "./feed";
import play from "./play";
import stride from "./stride";

/**
 * 计算四种小宠的呼吸、嗅探、鼓腮、咀嚼、歪头、伸展与跳跃。
 * @param input 物种、动作及漫游时钟。
 * @param time 该动作实际经过的秒数。
 * @param pet 当前骨架的造型和动作配置。
 * @param seconds 按待机节奏计算的呼吸和尾巴时钟。
 * @returns 供骨骼系统合成当前姿态的参数。
 */
export default function pose(input: IAvatarProps, time: number, pet: TPetDefinition<"small">, seconds: number): Record<string, number> {
  const hamster = pet.anatomy === "hamster";

  const pig = pet.anatomy === "guinea-pig";

  const m = poseFrame(input.pose, time);

  const angle = seconds * Math.PI * 2;

  const breathe = Math.sin(angle / 2.9);

  const sniff = Math.sin(angle * 3.55) * (.58 + .42 * Math.sin(angle / 2));

  const sway = Math.sin(angle / 2.1);

  const blink = {
    ParamEyeLOpen: m.open,
    ParamEyeROpen: poseFrame("idle", time + .023).open
  };

  const base = {
    ParamBreath: breathe,
    ParamTail: sway * .6,
    ParamTailTip: .45 * Math.sin(angle / 2.1 - .68),
    ParamNose: sniff,
    ParamHeadX: 0,
    ParamHeadY: -1.9 * breathe
  };

  switch (input.pose) {
    case "run": {
      return {
        ...base,
        ...blink,
        ...stride(input, time, pet.motion)
      };
    }
    case "feed": {
      return {
        ...base,
        ...feed(pet.motion.feed, time, m.nod)
      };
    }
    case "pet": {
      return {
        ...base,
        ParamHeadX: 9 * m.nuzzle,
        ParamHeadY: 4 + 4 * Math.cos(time * 5.6),
        ParamAngleZ: 9 * m.nuzzle,
        ParamAngleY: -.32,
        ParamAngleX: .46 * m.nuzzle,
        ParamEarL: .46 - .28 * m.nuzzle,
        ParamEarR: .59 + .23 * m.nuzzle,
        ParamPuff: .24,
        ParamSmile: 1
      };
    }
    case "play": {
      return {
        ...base,
        ...play(input, time, pet.motion)
      };
    }
    case "rest": {
      return {
        ParamRest: 1,
        ParamRoll: m.roll,
        ParamHeadY: 1.9 * m.breathe,
        ParamAngleZ: 7 + 10 * m.roll,
        ParamAngleY: .29,
        ParamHeadX: 7 * m.roll,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0,
        ParamEarL: .23 * m.roll,
        ParamEarR: -.18 * m.roll,
        ParamTail: m.breathe * .21,
        ParamNose: .21 * sniff,
        ParamBreath: m.breathe
      };
    }
    case "stretch": {
      const reach = .5 - .5 * Math.cos(time * Math.PI * 2 / 3);

      return {
        ...base,
        ParamStretch: 1,
        ParamStepFL: 36 * reach,
        ParamStepFR: 32 * reach,
        ParamHeadX: 7 * reach,
        ParamHeadY: 13 * reach,
        ParamAngleX: .55,
        ParamAngleY: .37,
        ParamAngleZ: 3 + 5 * reach,
        ParamPitch: (hamster || pig ? 3 : 9) + (hamster || pig ? 6 : 9) * reach,
        ParamMouthOpenY: reach,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0,
        ParamEarL: .19 * reach,
        ParamEarR: .31 * reach,
        ParamTail: .39 + reach * .44
      };
    }
    default: {
      const look = poseFrame("idle", Math.max(0, seconds - .17)).gaze;

      const grooming = Math.max(0, 1 - ((seconds % 9 - 4.64) / .63) ** 2) ** 2;

      return {
        ...base,
        ParamEyeLOpen: blink.ParamEyeLOpen * (1 - grooming),
        ParamEyeROpen: blink.ParamEyeROpen * (1 - grooming),
        ParamGroom: grooming,
        ParamRub: .5 + .5 * Math.cos(angle * 2.7),
        ParamHeadY: base.ParamHeadY + 4 * grooming,
        ParamHeadX: 3 * look,
        ParamAngleX: look * .64,
        ParamAngleY: .12 * breathe + .3 * grooming,
        ParamEyeBallX: m.gaze,
        ParamEyeBallY: .6 * grooming,
        ParamAngleZ: look * 4 + sway * 1.8,
        ParamEarL: 5.6 * m.ear + .13 * sway,
        ParamEarR: .33 * look - .16 * breathe,
        ParamPuff: hamster ? .37 * (1 + Math.cos(angle / 2)) : .09 * sniff
      };
    }
  }
}
