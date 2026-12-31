import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";

import gait from "../gait";
import step from "../step";
import type TPetDefinition from "../../species/TPetDefinition";

function crawl(input: IAvatarProps, time: number, motion: TPetDefinition<"turtle">["motion"]): Record<string, number> {
  const {
    angle, scale, cycle
  } = gait(input, time, motion);

  // 两个前足分别在第一、第三拍摆动，背甲前缘随前足抬起，后足摆动时压低。
  const rock = Math.sin(2 * angle);

  const result: Record<string, number> = {
    ParamRun: 1,
    ParamPitch: -1.55 * rock,
    ParamTail: Math.sin(angle - 0.76) * 0.33,
    ParamBob: -.9 * rock ** 2,
    ParamHeadX: 11 + 3.2 * Math.sin(angle - 0.5),
    ParamHeadY: 10 - 1.8 * Math.sin(2 * angle - .6),
    ParamAngleX: 0.68,
    ParamAngleZ: 3 + 1.5 * Math.sin(angle - 0.71),
    ParamEyeBallX: 0.78
  };

  // 四拍慢爬，每只脚在一个周期内支撑四分之三。摆脚两端的速度跟随桌面路线。
  for (const [
    index,
    id
  ] of [
      "HL",
      "FL",
      "HR",
      "FR"
    ].entries()) {
    const foot = step(cycle - index / 4, .75, scale);

    // 近侧脚越过远侧支撑脚时多收起一段，露出着地的趾尖。
    const height = (id[0] === "F" ? 8 : 7) + (id[1] === "L" ? 5 : 0);

    result[`ParamStep${id}`] = foot.distance;
    result[`ParamLift${id}`] = foot.lift * height;
  }

  return result;
}

/**
 * 通过伸缩头颈配合四肢支撑表现乌龟的七种动作。
 * @param input 宠物及当前动作、步态时钟。
 * @param time 当前动作的有效秒数。
 * @param pet 当前骨架的造型和动作配置。
 * @returns 本帧的头颈、爬行步幅和道具位置等参数。
 */
export default function pose(input: IAvatarProps, time: number, pet: TPetDefinition<"turtle">): Record<string, number> {
  const beat = time * 2 * Math.PI;

  const m = poseFrame(input.pose, time * 0.8);

  const breathe = Math.sin(beat / 3.7);

  const ambient = {
    ParamHeadY: -2 * breathe,
    ParamBreath: breathe,
    ParamTail: 0.25 * Math.sin(beat / 3),
    ParamEyeLOpen: m.open,
    ParamEyeROpen: m.open
  };

  switch (input.pose) {
    case "run": {
      return {
        ...ambient,
        ...crawl(input, time, pet.motion)
      };
    }
    case "feed": {
      const eat = (1 + Math.cos(beat / 1.54)) * 0.5;

      const chew = (1 + Math.cos(beat * 3 / 1.54)) * 0.5;

      const lid = Math.min(1, Math.max(0, (0.92 - eat) * 7));

      const open = lid * lid * (3 - 2 * lid);

      return {
        ...ambient,
        ParamFeed: 1,
        ParamHeadX: 8 + 5 * eat,
        ParamHeadY: 7 + 37 * eat + 1.6 * input.stage,
        ParamHeadScale: 0.87,
        ParamAngleY: 0.68 * eat,
        ParamAngleZ: 3 * eat,
        ParamEyeBallY: 0.98,
        ParamEyeLOpen: open,
        ParamEyeROpen: open,
        ParamMouthOpenY: 0.1 + 0.65 * chew + 0.25 * eat,
        ParamBite: chew * eat
      };
    }
    case "pet": {
      const hide = 0.5 - 0.5 * Math.cos(beat / 1.22);

      return {
        ...ambient,
        ParamHeadX: -9 - 7 * hide,
        ParamHeadY: 16 + 19 * hide,
        ParamHeadScale: 0.96 - 0.14 * hide,
        ParamAngleZ: 6 - 17 * hide,
        ParamAngleY: -0.23,
        ParamSmile: 1,
        ParamTail: 0.48 * m.nuzzle
      };
    }
    case "play": {
      const t = time % 2;

      // 下巴靠近球的左上沿时先蹭一下，球离开后收颈，目光继续跟随。
      const push = Math.sin(Math.min(1, t / 0.83) * Math.PI) ** 2;

      const kick = Math.min(1, Math.max(0, (t - 0.39) / 0.65));

      const back = Math.max(0, (t - 1.04) / 0.96);

      const roll = kick * (2 - kick) - back * back * (3 - 2 * back);

      return {
        ...ambient,
        ParamPlay: 1,
        ParamBallX: roll,
        ParamBallY: Math.max(0, 1 - ((t - 0.64) / 0.18) ** 2),
        ParamHeadScale: 0.83,
        ParamHeadX: -7 + 23 * push + 4 * roll,
        ParamHeadY: 4 + (17 + 2 * input.stage) * push,
        ParamAngleZ: 5 + 6 * push + 4 * roll,
        ParamAngleY: 0.64,
        ParamAngleX: 0.48 + 0.16 * push,
        ParamEyeBallX: 0.7 + 0.27 * roll,
        ParamEyeBallY: 0.85,
        ParamSmile: 0.86,
        ParamPitch: 3 * push
      };
    }
    case "rest": {
      const sleep = Math.sin(beat / 4.7);

      return {
        ...ambient,
        ParamRest: 1,
        ParamHeadX: -9,
        ParamHeadY: 68 + sleep * 1.6,
        ParamHeadScale: 0.52,
        ParamAngleZ: -5 + sleep * 2,
        ParamTail: sleep * 0.11
      };
    }
    case "stretch": {
      const lift = (1 - Math.cos(beat / 3.8)) * 0.5;

      return {
        ...ambient,
        ParamStretch: 1,
        ParamReach: lift,
        ParamAngleZ: -14 * lift,
        ParamHeadScale: 0.91,
        ParamHeadX: 8 + 5 * lift,
        ParamHeadY: -27 * lift,
        ParamAngleY: -0.49 * lift,
        ParamPitch: -5 * lift,
        ParamMouthOpenY: 0.8 * lift
      };
    }
    default: {
      const turn = poseFrame("idle", Math.max(0, time * 0.8 - 0.24)).gaze;

      return {
        ...ambient,
        ParamHeadX: 4 * turn,
        ParamAngleX: 0.18 + 0.5 * turn,
        ParamAngleZ: 6 * turn + 1.7 * breathe,
        ParamEyeBallX: m.gaze,
        ParamEyeBallY: -0.3 * m.gaze
      };
    }
  }
}
