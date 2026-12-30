import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";

import type TPetDefinition from "../../species/TPetDefinition";
import play from "./play";
import stride from "./stride";

/**
 * 驱动树栖宠物七种动作以及独立的呼吸、鼻尖颤动、耳尖和尾尖滞后。
 * @param input 角色、姿态与路线。
 * @param time 进入此动作后的秒数。
 * @param pet 当前骨架的造型和动作配置。
 * @returns 本帧骨骼参数。
 */
export default function pose(input: IAvatarProps, time: number, pet: TPetDefinition<"canopy">): Record<string, number> {
  const m = poseFrame(input.pose, time);

  const angle = time * 2 * Math.PI;

  const sniff = Math.sin(angle * 3.7) * (.62 + .38 * Math.sin(angle / 2));

  const base = {
    ParamTail: .61 * m.wag,
    ParamTailTip: .57 * m.tip,
    ParamNose: sniff,
    ParamHeadY: -2 * m.breathe,
    ParamBreath: m.breathe,
    ParamEyeLOpen: m.open,
    ParamEyeROpen: poseFrame(input.pose, time + .023).open
  };

  switch (input.pose) {
    case "run": {
      return {
        ...base,
        ...stride(input, time, pet.motion)
      };
    }
    case "play": {
      return {
        ...base,
        ...play(pet.motion.play === "sugar-glider", time)
      };
    }
    case "feed": {
      const glider = pet.motion.feed === "sugar-glider";

      const swallow = Math.min(1, Math.max(0, (.78 - m.nod) / .21));

      // 蜜袋鼯将杯子贴在唇下，快速舔两小口后才换一次角度。
      const sip = (.5 + .5 * Math.cos(angle * 2.5)) ** 1.5;

      const chew = (glider ? sip : .5 - .5 * Math.cos(angle * 3.35)) * (1 - swallow);

      const tilt = glider ? 4 * Math.sin(angle / 1.6) : 25 * Math.sin(angle / 1.6) * (1 - swallow);

      return {
        ...base,
        ParamFeed: 1,
        ParamHeadY: glider ? 2 + 10 * chew - 9 * swallow : 9 + 3 * chew - 13 * swallow,
        ParamFoodTilt: tilt,
        ParamTongue: glider ? chew : 0,
        ParamAngleZ: -.18 * tilt,
        ParamAngleY: .6 - .82 * swallow,
        ParamEyeBallY: .76,
        ParamEyeLOpen: (1 - swallow) * m.open,
        ParamEyeROpen: (1 - swallow) * m.open,
        ParamMouthOpenY: .82 * chew,
        ParamChew: chew,
        ParamLowerFood: 18 * swallow,
        ParamPuff: (glider ? .34 : .79) * (1 - swallow) + .21 * chew,
        ParamEarL: .24 * chew,
        ParamEarR: .27 * swallow,
        ParamSmile: .42
      };
    }
    case "pet": {
      return {
        ...base,
        ParamHeadX: 9 * m.nuzzle,
        ParamHeadY: 6 + 5 * Math.cos(time * 5.6),
        ParamAngleZ: 9 * m.nuzzle,
        ParamAngleX: .34 * m.nuzzle,
        ParamAngleY: -.16,
        ParamEarL: .56 - .21 * m.nuzzle,
        ParamEarR: .44 + .27 * m.nuzzle,
        ParamPuff: .29,
        ParamSmile: 1
      };
    }
    case "rest": {
      return {
        ...base,
        ParamRest: 1,
        ParamRoll: m.roll,
        ParamHeadY: 1.8 * m.breathe,
        ParamHeadX: 5 * m.roll,
        ParamAngleZ: 7 + 10 * m.roll,
        ParamAngleY: .24,
        ParamTail: m.breathe * .24,
        ParamTailTip: m.breathe * .15,
        ParamNose: .17 * sniff,
        ParamEarL: .21 * m.roll,
        ParamEarR: -.16 * m.roll
      };
    }
    case "stretch": {
      const forward = .5 - .5 * Math.cos(angle / 3);

      return {
        ...base,
        ParamStretch: 1,
        ParamHeadY: 20 * forward,
        ParamHeadX: 9 * forward,
        ParamAngleX: .54,
        ParamAngleY: .31,
        ParamAngleZ: 5 + 6 * forward,
        ParamPitch: 8 + 11 * forward,
        ParamReach: forward,
        ParamStepFL: 34 * forward,
        ParamStepFR: 30 * forward,
        ParamEarL: .2 * forward,
        ParamEarR: .33 * forward,
        ParamTail: .28 + .45 * forward,
        ParamMouthOpenY: forward
      };
    }
    default: {
      const look = poseFrame("idle", Math.max(0, time - .16)).gaze;

      const grooming = Math.max(0, 1 - ((time % 9 - 4.55) / .81) ** 2) ** 2;

      return {
        ...base,
        ParamGroom: grooming,
        ParamRub: Math.cos(angle * 2.85),
        ParamHeadX: 4 * look,
        ParamHeadY: base.ParamHeadY + 7 * grooming,
        ParamAngleX: look * .62,
        ParamAngleY: .13 * m.breathe + .23 * grooming,
        ParamAngleZ: look * 3.7 + 1.9 * m.wag,
        ParamEyeLOpen: base.ParamEyeLOpen * (1 - grooming),
        ParamEyeROpen: base.ParamEyeROpen * (1 - grooming),
        ParamEyeBallX: m.gaze,
        ParamEarL: 4.9 * m.ear + .13 * m.wag,
        ParamEarR: .32 * look - .12 * m.breathe,
        ParamPuff: .15 * sniff
      };
    }
  }
}
