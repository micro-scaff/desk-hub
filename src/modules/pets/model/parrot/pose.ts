import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";

import gait from "../gait";
import type TPetDefinition from "../../species/TPetDefinition";

/**
 * 鸟喙逐粒啄食、飞行跟随路线，玩耍时抬翅轻敲铃铛。
 * @param input 宿主的朝向、行为与行进时钟。
 * @param time 当前行为的有效秒数。
 * @param pet 当前骨架的造型和动作配置。
 * @returns 对应姿态的局部关节与道具参数。
 */
export default function pose(input: IAvatarProps, time: number, pet: TPetDefinition<"parrot">): Record<string, number> {
  const beat = time * 2 * Math.PI;

  const motion = poseFrame(input.pose, time);

  const breath = Math.sin(beat / 2.34);

  const ambient = {
    ParamBreath: breath,
    ParamEyeLOpen: motion.open,
    ParamEyeROpen: motion.open,
    ParamTail: Math.sin(beat / 2.74) * 0.45,
    ParamHeadY: -breath * 1.7,
    ParamPlume: Math.sin(beat / 3.1) * 0.29
  };

  switch (input.pose) {
    case "run": {
      const phase = gait(input, time, pet.motion).angle;

      const power = Math.cos(phase);

      return {
        ...ambient,
        ParamRun: 1,
        ParamJump: -33 - 7 * Math.sin(phase - 0.35),
        ParamPitch: 9 + 3 * Math.cos(phase - 0.8),
        ParamHeadX: 28 + 1.5 * power,
        ParamHeadY: 35 + 3 * Math.sin(phase - 0.86),
        ParamHeadScale: 0.79,
        ParamAngleX: 0.84,
        ParamAngleZ: -4 + 2 * power,
        ParamEyeBallX: 0.68,
        ParamTail: Math.sin(phase - 1.24) * 0.72,
        ParamWing: 90 + 66 * power,
        ParamFan: Math.sin(phase - 0.63),
        ParamPlume: -0.67 + 0.22 * power
      };
    }
    case "pet": {
      const rub = motion.nuzzle;

      return {
        ...ambient,
        ParamHeadX: rub * 8,
        ParamHeadY: 10 + rub * 4,
        ParamAngleY: -0.28,
        ParamAngleX: rub * 0.52,
        ParamAngleZ: -7 + 10 * rub,
        ParamPlume: rub * 0.9,
        ParamMouthOpenY: 0.43 + 0.36 * rub,
        ParamWing: 9 - 5 * rub,
        ParamSmile: 1
      };
    }
    case "feed": {

      // 快啄两粒后侧头找下一粒。喙离碗时衔起种子，合喙后吞下。
      const cycle = time % 3.2;

      const start = cycle < .55 ? 0 : (cycle < 1.46 ? .55 : 1.46);

      const end = cycle < .55 ? .55 : (cycle < 1.46 ? 1.46 : 3.2);

      const lift = cycle - start;

      const strike = Math.min(lift, end - cycle);

      const peck = Math.max(0, 1 - (strike / .24) ** 2) ** 2;

      const grain = Math.min(1, lift / .05, Math.max(0, (.31 - lift) / .2));

      const dip = .78 + .22 * peck - .21 * Math.max(0, 1 - ((cycle - 2.35) / .62) ** 2) ** 2;

      return {
        ...ambient,
        ParamFeed: 1,
        ParamGrain: grain,
        ParamAngleY: 0.72 * dip,
        ParamHeadScale: 0.92,
        ParamHeadY: 139 * dip - 78 + input.stage * 2,
        ParamHeadX: 5 * Math.sin(beat / 3.2),
        ParamPitch: 4 * dip,
        ParamAngleZ: 8 * Math.sin(beat / 1.6) * (1 - peck),
        ParamPlume: .75 * peck - .38 * grain,
        ParamEyeBallY: 0.95,
        ParamMouthOpenY: .95 * peck + .23 * grain * (1 - peck),
        ParamEyeLOpen: 1 - peck,
        ParamEyeROpen: 1 - peck
      };
    }
    case "rest": {
      const slow = Math.sin(beat / 4.2);

      return {
        ...ambient,
        ParamRest: 1,
        ParamTail: 0.17 * slow,
        ParamAngleZ: -21 + slow * 2,
        ParamAngleX: -0.57,
        ParamAngleY: 0.53,
        ParamHeadX: -11,
        ParamHeadY: 46 + slow * 2,
        ParamHeadScale: 0.94,
        ParamPlume: -0.92,
        ParamWing: -3
      };
    }
    case "stretch": {
      const open = (1 - Math.cos(beat / 3)) * 0.5;

      return {
        ...ambient,
        ParamStretch: 1,
        ParamHeadY: 4 - open * 5,
        ParamAngleZ: 12 * open,
        ParamAngleY: -0.41 * open,
        ParamWing: 16 + 92 * open,
        ParamFan: 0.58 * open,
        ParamTail: open,
        ParamMouthOpenY: 0.87 * open
      };
    }
    case "play": {
      const phase = time % 1;

      const tap = Math.sin(Math.PI * Math.min(1, phase / 0.53)) ** 2;

      const ring = Math.max(0, phase - 0.22);

      const chime = Math.sin(ring * Math.PI * 6) * (1 - ring / 0.78) ** 2;

      return {
        ...ambient,
        ParamPlay: 1,
        ParamHeadX: -5 + 6 * tap,
        ParamHeadY: 14 - 5 * tap,
        ParamAngleZ: 8 - 7 * tap,
        ParamAngleX: 0.48 + 0.08 * chime,
        ParamEyeBallX: 0.76 + 0.23 * chime,
        ParamEyeBallY: 0.89 - 0.15 * Math.abs(chime),
        ParamReach: tap,
        ParamChime: chime,
        ParamMouthOpenY: 0.3 + 0.6 * tap
      };
    }
    default: {
      const turn = poseFrame("idle", Math.max(0, time - 0.19)).gaze;

      const chirp = Math.max(0, 1 - ((time % 9 - 4.8) / 0.55) ** 2);

      return {
        ...ambient,
        ParamAngleZ: 14 * turn + 1.7 * breath,
        ParamAngleX: 0.65 * turn,
        ParamHeadX: 6 * turn,
        ParamHeadY: -1.6 * breath + Math.abs(turn) * 4 - 2 * chirp,
        ParamEyeBallX: motion.gaze,
        ParamEyeBallY: -0.33 * motion.gaze,
        ParamPlume: ambient.ParamPlume + 0.62 * chirp - 0.33 * Math.abs(turn),
        ParamMouthOpenY: chirp * (0.55 + 0.44 * Math.cos(beat * 2.7))
      };
    }
  }
}
