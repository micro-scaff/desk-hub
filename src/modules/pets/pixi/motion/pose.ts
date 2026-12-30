import type IAvatarProps from "@/shared/avatar/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";

import idle from "./idle";
import stride from "./stride";

/**
 * 将七种动作的节律映射到独立的眼睑、耳朵、口鼻、脊柱和四肢。
 * @param input 物种、动作与可选的外部步态时钟。
 * @param time 当前动作开始后的秒数。
 * @returns 该动作主动控制的关节和道具参数。
 */
export default function pose(input: IAvatarProps, time: number): Record<string, number> {
  if (input.pose === "run") {
    return stride(input, time);
  }

  const dog = input.kind === "dog";

  const beat = time * Math.PI * 2;

  const breath = Math.sin(beat / (dog ? 2.4 : 3.2));

  const wag = beat / (dog ? 1.18 : 3.35);

  const ambient = {
    ParamBreath: breath,
    ParamTail: Math.sin(wag) * (dog ? 0.58 : 0.45),
    ParamTailTip: Math.sin(wag - 0.86) * 0.49,
    ParamMouthOpenY: dog ? 0.54 + 0.06 * breath : 0,
    ParamTongue: dog ? 0.46 + 0.07 * breath : 0
  };

  switch (input.pose) {
    case "rest": {
      const m = poseFrame(input.pose, time);

      const side = Math.abs(m.roll);

      return {
        ParamRest: 1,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0,
        ParamHeadY: 75 - 4 * side + m.breathe * (dog ? 2.2 : 1.7),
        ParamHeadX: 11 + 12 * m.roll,
        ParamHeadScale: 0.87,
        ParamAngleZ: 8 + 25 * m.roll,
        ParamAngleY: 0.26,
        ParamRoll: m.roll,
        ParamPitch: 8 * m.roll,
        ParamBreath: m.breathe,
        ParamTail: 0.27 * m.breathe,
        ParamTailTip: (dog ? 0.16 : 0.25) * Math.sin(time * 1.65 - 0.52),
        ParamStepFL: -16 - 3 * side,
        ParamStepFR: 33 + 4 * side,
        ParamTiltFL: -38 * m.roll,
        ParamTiltFR: 48 * m.roll,
        ParamLiftFL: 6 * side,
        ParamLiftFR: 6 * side,
        ParamEarL: 0.22 * m.roll,
        ParamEarR: -0.22 * m.roll
      };
    }
    case "pet": {
      const rub = poseFrame(input.pose, time).nuzzle;

      return {
        ...ambient,
        ParamHeadX: rub * 10 - 3,
        ParamHeadY: (dog ? 1 : 4) + 6 * Math.cos(time * 5.6),
        ParamAngleX: 0.53 * rub,
        ParamAngleY: -0.34,
        ParamAngleZ: rub * 11 - 3,
        ParamBob: -2 * rub,
        ParamEarL: rub * (dog ? 0.5 : 0.27),
        ParamEarR: -rub * (dog ? 0.58 : 0.36),
        ParamTail: dog ? 0.64 * Math.sin(1.8 * wag) : 0.4 * rub
      };
    }
    case "feed": {
      const m = poseFrame(input.pose, time);

      const swallow = Math.max(0, (0.78 - m.nod) / 0.21);

      // 先看向下一口，鼻尖随后移到碗里相邻的粮粒上，吞咽时回正。
      const sweep = Math.PI * time / 1.6;

      const search = Math.cos(sweep) * (1 - swallow);

      // 舔到食物时合眼，抬头吞咽后再睁开。
      const open = Math.max(0, 1 - 1.6 * m.lick - 1.25 * swallow);

      return {
        ParamFeed: 1,
        ParamHeadY: -5 + 54 * m.nod + input.stage * 2.5,
        ParamHeadX: -2 + 5 * search,
        ParamHeadScale: 0.91,
        ParamAngleX: 0.2 * search,
        ParamAngleY: 0.82 * m.nod,
        ParamAngleZ: -2 * search,
        ParamPitch: 4 * m.nod,
        ParamBreath: swallow,

        // 两只前掌分落碗的两侧，后脚收进腹下。
        ParamStepFL: -34,
        ParamStepFR: 41,
        ParamStepHL: 15,
        ParamStepHR: -9,
        ParamMouthOpenY: (dog ? 0.95 : 0.75) * m.lick,
        ParamTongue: m.lick,
        ParamSmile: 0.5,
        ParamEarL: 0.34 * m.lick - 0.3 * swallow,
        ParamEarR: 0.29 * m.lick - (dog ? 0.23 : 0) * swallow,
        ParamEyeBallX: 0.72 * Math.cos(sweep + 0.32),
        ParamEyeBallY: 0.75,
        ParamEyeLOpen: open,
        ParamEyeROpen: open,
        ParamTail: Math.sin(wag) * 0.31
      };
    }
    case "play": {
      const m = poseFrame(input.pose, time);

      const jump = time % 1;

      // 伸爪后短暂停在触球位置，腕部稍迟回收，低帧率下也能看到接触。
      const reach = 1 - Math.cos(Math.PI * Math.min(1, Math.max(0, (jump - 0.16) / 0.52))) ** 4;

      // 球在伸爪顶点折返，落地后沿第二段抛物线弹回。
      const ball = (jump + 0.58) % 1;

      const height = 1 - (1 - Math.abs(2 * ball - 1)) ** 2;

      return {
        ...ambient,
        ParamPlay: 1,
        ParamReach: reach,
        ParamJump: -(dog ? 18 : 14) * m.hop,
        ParamHeadY: 10 * m.crouch + 3,
        ParamHeadX: -5 + 4 * reach,
        ParamAngleX: 0.65,
        ParamAngleY: 0.42 - 0.36 * height,
        ParamAngleZ: 5 * Math.sin(beat),
        ParamHeadScale: 0.94,
        ParamBob: 9 * m.crouch,
        ParamStepFR: (dog ? 39 : 40) * reach,
        ParamLiftFR: 39 * reach,
        ParamTiltFR: (47 + 9 * Math.sin(beat - 2.64)) * reach,
        ParamLiftFL: 8 * m.hop,
        ParamLiftHL: 5 * m.hop,
        ParamLiftHR: 4 * m.hop,
        ParamStepHL: -7 * m.hop,
        ParamStepHR: 6 * m.hop,
        ParamTiltHL: -22 * m.hop,
        ParamTiltHR: 18 * m.hop,
        ParamEyeBallX: 0.96 - 0.17 * height,
        ParamEyeBallY: 0.91 - 0.86 * height,
        ParamBallX: 0.58 + 0.42 * Math.sin(ball * Math.PI) ** 2,
        ParamBallY: height * (dog ? 0.85 : 0.81),
        ParamSmile: 1,
        ParamEarL: -(dog ? 0.69 : 0.35) * m.hop + 0.32 * m.crouch,
        ParamEarR: -(dog ? 0.54 : 0.28) * m.hop + 0.23 * m.crouch
      };
    }
    case "stretch": {
      const stretch = 0.5 - 0.5 * Math.cos(beat / 3);

      return {
        ParamStretch: 1,
        ParamAngleX: 0.44,
        ParamAngleZ: 4 + 2 * stretch,
        ParamAngleY: 0.4,
        ParamHeadY: 32 + 34 * stretch,
        ParamHeadX: 23 + 9 * stretch,
        ParamHeadScale: 0.85,
        ParamPitch: 14 + 9 * stretch,
        ParamStepFL: 42 + 25 * stretch,
        ParamStepFR: 39 + 25 * stretch,
        ParamStepHL: -21,
        ParamStepHR: -92,
        ParamEarL: -0.45 * stretch,
        ParamEarR: -0.31 * stretch,
        ParamTail: stretch * 0.55 + (dog ? 0.32 * Math.sin(wag) : 0),
        ParamTailTip: (dog ? 0.4 : 0.25) * Math.sin(wag - 0.86),
        ParamMouthOpenY: stretch,
        ParamTongue: stretch * 0.38,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0
      };
    }
    default: {
      return idle(dog, time, ambient);
    }
  }
}
