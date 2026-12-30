import type IAvatarProps from "@/shared/avatar/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";

import stride from "./stride";

const tempo: Partial<Record<IAvatarProps["kind"], number>> = {
  hamster: 1.23,
  "guinea-pig": .81,
  chinchilla: .94
};

/**
 * 计算四种小宠的呼吸、嗅探、鼓腮、咀嚼、歪头、伸展与跳跃。
 * @param input 物种、动作及漫游时钟。
 * @param time 该动作实际经过的秒数。
 * @returns 供骨骼系统合成当前姿态的参数。
 */
export default function pose(input: IAvatarProps, time: number): Record<string, number> {
  const hamster = input.kind === "hamster";

  const pig = input.kind === "guinea-pig";

  const seconds = time * (tempo[input.kind] ?? 1);

  const elapsed = input.pose === "idle" ? seconds : time;

  const m = poseFrame(input.pose, elapsed);

  const angle = seconds * Math.PI * 2;

  const breathe = Math.sin(angle / 2.9);

  const sniff = Math.sin(angle * 3.55) * (.58 + .42 * Math.sin(angle / 2));

  const sway = Math.sin(angle / 2.1);

  const blink = {
    ParamEyeLOpen: m.open,
    ParamEyeROpen: poseFrame("idle", elapsed + .023).open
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
        ...stride(input, time)
      };
    }
    case "feed": {
      const swallow = 1 - Math.min(1, Math.max(0, (m.nod - .57) / .21));

      const bite = (1 - Math.cos(angle * 2.62)) / 2 * (1 - swallow);

      const open = Math.min(1, 1.45 * (1 - swallow));

      return {
        ...base,
        ParamFeed: 1,
        ParamHeadY: 8 + 3 * bite - 11 * swallow,
        ParamAngleY: .44 - .57 * swallow,
        ParamEyeBallY: .68,
        ParamEyeLOpen: open,
        ParamEyeROpen: open,
        ParamMouthOpenY: bite * .84,
        ParamChew: bite,
        ParamLowerFood: 16 * swallow,
        ParamPuff: (hamster ? .7 : .24) * (1 - swallow) + .27 * bite,
        ParamEarL: .2 * bite,
        ParamEarR: .24 * swallow,
        ParamSmile: .43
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
      const phase = (time + .56) % 1;

      const height = 1 - (1 - Math.abs(2 * phase - 1)) ** 2;

      const reach = Math.max(0, 1 - ((time % 1 - .44) / .29) ** 2) ** 2;

      return {
        ...base,
        ParamPlay: 1,
        ParamBallX: .51 + .49 * Math.sin(phase * Math.PI),
        ParamBallY: height,
        ParamReach: reach,
        ParamJump: -(pig ? 31 : (hamster ? 10 : 22)) * m.hop,
        ParamBob: 8 * m.crouch,
        ParamHeadY: 5 * m.crouch,
        ParamAngleX: .65,
        ParamAngleY: .55 - .43 * height,
        ParamAngleZ: 4 * sway + (pig ? 9 : 2) * m.hop,
        ParamEarL: .44 * m.hop - .25 * m.crouch,
        ParamEarR: .21 * m.hop - .15 * m.crouch,
        ParamStepHL: -7 * m.hop,
        ParamStepHR: 7 * m.hop,
        ParamEyeBallX: .93,
        ParamEyeBallY: .93 - .7 * height,
        ParamSmile: .92,
        ParamMouthOpenY: .61 * m.hop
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
