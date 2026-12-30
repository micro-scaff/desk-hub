import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";

import gait from "../gait";
import type TPetDefinition from "../../species/TPetDefinition";
import ease from "../ease";
import slither from "./slither";

/**
 * 沿路线传播体波，觅食时依次探信、含蛋、抬头和吞咽。
 * @param input 当前物种的动作与路线时钟。
 * @param time 当前动作经过的秒数。
 * @param pet 当前骨架的造型和动作配置。
 * @returns 颈部、躯干、蛇信和道具的位置参数。
 */
export default function pose(input: IAvatarProps, time: number, pet: TPetDefinition<"snake">): Record<string, number> {
  const m = poseFrame(input.pose, time);

  const beat = 2 * Math.PI * time;

  const sway = Math.sin(beat / 3.6);

  const flick = Math.max(0, Math.cos(beat / 2.65)) ** 6;

  const base = {
    ParamHeadX: 6 * sway,
    ParamHeadY: 3 * Math.sin(beat / 3.1),
    ParamAngleZ: 4 * sway,
    ParamEyeLOpen: m.open,
    ParamEyeROpen: m.open,
    ParamEyeBallX: m.gaze,
    ParamAngleX: .54 * m.gaze,
    ParamTongue: flick * (.81 + .19 * Math.cos(3 * beat)),
    ParamTail: Math.sin(beat / 2.8 - .32),
    ParamBreath: Math.sin(beat / 3.1)
  };

  switch (input.pose) {
    case "run": {

      // 正余弦分开过渡，转身与暂停时相位跨过整圈也不会倒卷。
      const wave = gait(input, time, pet.motion).angle;

      const travel = {
        ParamRun: 1,
        ParamWaveSin: Math.sin(wave),
        ParamWaveCos: Math.cos(wave)
      };

      const {
        head, point
      } = slither(travel);

      return {
        ...base,
        ...travel,
        ParamHeadScale: .61,
        ParamHeadX: head - 132,
        ParamHeadY: point(head, 0)[1] - 98,
        ParamAngleX: 1,
        ParamEyeBallX: 1,
        ParamAngleZ: 5 * Math.cos(wave),
        ParamTail: Math.sin(wave - 1.24)
      };
    }
    case "feed": {
      const t = time % 3.2;

      const bite = ease((t - .35) / .54) * ease((1.66 - t) / .6);

      const lift = ease((t - 1) / .63) * ease((2.82 - t) / .71);

      const swallow = ease((t - 1.49) / .97);

      const closed = ease((t - 1.36) / .33) * ease((2.6 - t) / .35);

      return {
        ...base,
        ParamFeed: 1,
        ParamHeadX: 14 + 4 * bite,
        ParamHeadY: 30 + 42 * bite - 42 * lift,
        ParamAngleZ: -4 * lift,
        ParamAngleX: .15,
        ParamEyeBallY: .87 - lift,
        ParamEyeLOpen: 1 - closed,
        ParamEyeROpen: 1 - closed,
        ParamTongue: ease((.56 - t) / .31) * Math.sin(beat * 1.6) ** 2,
        ParamMouthOpenY: ease((t - .53) / .33) * ease((1.77 - t) / .26),
        ParamEgg: ease((t - .74) / .18),
        ParamSwallow: swallow,
        ParamShell: ease(t / .16) * ease((1.71 - t) / .23)
      };
    }
    case "play": {
      const t = time % 2;

      const reach = ease(t / .47) * ease((1.06 - t) / .37);

      const spin = ease((t - .49) / 1.49);

      return {
        ...base,
        ParamPlay: 1,
        ParamHeadScale: .91,
        ParamHeadX: -24 + 17 * reach,
        ParamHeadY: -3 + 22 * reach,
        ParamAngleX: .78,
        ParamAngleZ: -9 * reach,
        ParamEyeBallX: .92,
        ParamEyeBallY: .74 - .24 * reach,
        ParamTongue: ease((t - .21) / .27) * ease((.84 - t) / .24),
        ParamSpin: 720 * (1 - (1 - spin) ** 3)
      };
    }
    case "pet": {
      return {
        ...base,
        ParamHeadX: 16 * m.nuzzle,
        ParamHeadY: 12 + 6 * Math.cos(beat),
        ParamAngleZ: 14 * m.nuzzle,
        ParamTongue: 0
      };
    }
    case "stretch": {
      const extend = Math.sin(beat / 6) ** 2;

      return {
        ...base,
        ParamStretch: 1,
        ParamHeadX: 27 * extend,
        ParamHeadY: -16 * extend,
        ParamAngleZ: -9 * extend,
        ParamMouthOpenY: .96 * extend,
        ParamTongue: 0,
        ParamEyeLOpen: 1 - extend,
        ParamEyeROpen: 1 - extend
      };
    }
    case "rest": {
      return {
        ...base,
        ParamRest: 1,
        ParamHeadX: 3 + 6 * m.roll,
        ParamHeadY: 54 + 1.7 * m.breathe,
        ParamHeadScale: .93,
        ParamAngleZ: 9 + 6 * m.roll,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0,
        ParamTongue: 0,
        ParamTail: -.8 + .09 * m.breathe
      };
    }
    default: {
      return base;
    }
  }
}
