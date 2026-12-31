import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";

import gait from "../gait";
import step from "../step";
import type TPetDefinition from "../../species/TPetDefinition";

function walk(input: IAvatarProps, time: number, motion: TPetDefinition<"burrow">["motion"]): Record<string, number> {
  const spiny = motion.run === "hedgehog";

  const {
    cycle, angle: wave, scale
  } = gait(input, time, motion);

  // 刺猬向前探鼻时压低头颈，水豚的头部随肩膀缓慢换重心。
  const scent = spiny ? .5 + .5 * Math.cos(wave / 3) : 0;

  const frame: Record<string, number> = {
    ParamRun: 1,
    ParamBob: Math.cos(2 * wave - .4) * (spiny ? 1.4 : 2.1),
    ParamPitch: Math.cos(2 * wave - .72) * (spiny ? 1.2 : 2),
    ParamAngleX: .87 + .07 * scent,
    ParamAngleZ: Math.sin(wave - .5) * (spiny ? 1.6 : 2.4) + 6 * scent,
    ParamEyeBallX: .63,
    ParamEyeBallY: .86 * scent,
    ParamHeadX: spiny ? 5 * scent : -3 * Math.sin(wave - .25),
    ParamHeadY: spiny ? 3 + 12 * scent + Math.sin(2 * wave) : 2 * Math.cos(wave - .7)
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    const fore = id.startsWith("F");

    // 同侧后足先承重，前足随后落下，左右两侧错开半个周期。
    const lag = (id.endsWith("L") ? 0 : .5) - (fore ? 0 : (spiny ? .32 : .25));

    const foot = step(cycle - lag, spiny ? .59 : .62, scale);

    frame[`ParamStep${id}`] = foot.distance;
    frame[`ParamLift${id}`] = (fore ? 16 : 14) * foot.lift * (spiny ? .72 : 1);
    frame[`ParamTilt${id}`] = foot.tilt * (spiny ? 15 : 28);
    frame[`ParamPressure${id}`] = foot.pressure;
  }

  return frame;
}

/**
 * 刺猬收拢四肢、探鼻拱栗子，水豚啃叶、泡柚子浴，散步时保持四拍支撑。
 * @param input 当前角色和动作意图。
 * @param time 此动作持续的秒数。
 * @param pet 当前骨架的造型和动作配置。
 * @returns 当前骨骼参数。
 */
export default function pose(input: IAvatarProps, time: number, pet: TPetDefinition<"burrow">): Record<string, number> {
  const spiny = pet.anatomy === "hedgehog";

  const m = poseFrame(input.pose, time);

  const wave = time * Math.PI * 2;

  const breath = Math.sin(wave / (spiny ? 2.1 : 3.5));

  const base = {
    ParamBreath: breath,
    ParamBob: breath * 1.5,
    ParamSniff: Math.sin(wave * (spiny ? 3.1 : 1.24)) * (.68 + .32 * breath),
    ParamEyeLOpen: m.open,
    ParamEyeROpen: m.open,
    ParamEarL: .22 * Math.sin(wave * .76),
    ParamEarR: .23 * Math.sin(wave * .76 + .52)
  };

  switch (input.pose) {
    case "run": {
      return {
        ...base,
        ...walk(input, time, pet.motion)
      };
    }
    case "pet": {
      return {
        ...base,
        ParamAngleZ: 10 * m.nuzzle,
        ParamHeadX: 9 * m.nuzzle,
        ParamHeadY: 4 * breath,
        ParamEarL: -.62,
        ParamEarR: .62
      };
    }
    case "feed": {
      const nibble = pet.motion.feed === "hedgehog";

      const lift = Math.min(1, Math.max(0, (.78 - m.nod) / .21));

      const chew = (1 - lift) * (.5 + .5 * Math.cos(wave * (nibble ? 2.5 : 1.25)));

      return {
        ...base,
        ParamFeed: 1,
        ParamPull: nibble ? 0 : Math.min(1, (time % 3.2) / 2.2) * (1 - lift),
        ParamAngleZ: nibble ? -4 * chew : 4 * breath,
        ParamHeadY: 20 - 23 * lift + (nibble ? 4 : -4) * chew,
        ParamMouthOpenY: chew,
        ParamEyeBallY: .7,
        ParamLower: lift,
        ParamEyeLOpen: 1 - lift,
        ParamEyeROpen: 1 - lift
      };
    }
    case "play": {
      if (pet.motion.play === "hedgehog") {
        const reach = Math.max(0, Math.cos(wave)) ** 2;

        return {
          ...base,
          ParamPlay: 1,
          ParamAngleX: .76,
          ParamHeadX: 28 + 10 * reach,
          ParamEyeBallX: .87,
          ParamEyeBallY: .63,
          ParamHeadY: 22 + 14 * reach,
          ParamAngleZ: 5 * reach,
          ParamBallX: 1 - reach,
          ParamBallY: Math.sin(wave) ** 2 * (1 - reach)
        };
      }

      return {
        ...base,
        ParamPlay: 1,
        ParamBath: 1,
        ParamSteam: time,
        ParamAngleZ: 4 * breath,
        ParamHeadY: 7 + 3 * breath,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0
      };
    }
    case "rest": {
      const curl = spiny ? .89 + .08 * breath : 0;

      return {
        ...base,
        ParamRest: 1,
        ParamCurl: curl,
        ParamHeadY: (spiny ? 26 : 47) + 3 * breath,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0,
        ParamAngleZ: spiny ? -15 : -8
      };
    }
    case "stretch": {
      const reach = Math.sin(Math.PI * Math.min(1, (time % 3) / 3)) ** 2;

      return {
        ...base,
        ParamStretch: 1,
        ParamReach: reach,
        ParamHeadY: 13 + 17 * reach,
        ParamPitch: 6 * reach,
        ParamAngleX: .65,
        ParamEyeLOpen: 1 - reach,
        ParamEyeROpen: 1 - reach
      };
    }
    default: {
      const tilt = Math.sin(wave * .23);

      const peer = spiny ? Math.max(0, Math.cos(wave * .27) - .4) * 14 : 0;

      return {
        ...base,
        ParamEyeBallX: m.gaze,
        ParamAngleX: .55 * m.gaze,
        ParamHeadY: 2 * breath - peer,
        ParamAngleZ: tilt * (spiny ? 4 : 2),
        ParamHeadX: m.gaze * 4
      };
    }
  }
}
