/** 狗狗的专属动作采样。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import pulse from "../../../utils/math/pulse";
import detail from "./detail";
import fetchDisc from "./fetchDisc";
import meal from "./meal";
import idle from "./idle";
import stride from "./stride";

/**
 * 将七种动作的节律映射到独立的眼睑、耳朵、口鼻、脊柱和四肢。
 * @param input 物种、动作与可选的外部步态时钟。
 * @param time 当前动作开始后的秒数。
 * @param local 听觉、呼吸与垂耳的物种时钟。
 * @returns 该动作主动控制的关节和道具参数。
 */
export default function sample(input: IAvatarProps, time: number, local: number): Record<string, number> {
  if (input.pose === "run") {
    return stride(input, time);
  }

  const beat = time * Math.PI * 2;

  const breath = Math.sin(local * 2.62);

  const wag = beat / 1.18;

  const ambient = {
    ParamBreath: breath,
    ParamTail: Math.sin(wag) * (.66 - .09 * input.stage),
    ParamTailTip: Math.sin(wag - 0.86) * 0.49,
    ParamMouthOpenY: 0.54 + 0.06 * breath,
    ParamTongue: 0.46 + 0.07 * breath
  };

  if (input.action && input.action !== "idle" && input.action !== "sleep" && input.pose !== "play" && input.pose !== "feed" && input.pose !== "stretch" && input.action !== "pet") {
    return detail(input, time, ambient);
  }

  switch (input.pose) {
    case "rest": {
      const roll = (time % 24 < 12 ? 1 : -1) * pulse(time % 12, 1.8, 3.4, 8.2, 10);

      const breathe = Math.sin(1.65 * time);

      const side = Math.abs(roll);

      return {
        ParamRest: 1,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0,
        ParamHeadY: 75 - 4 * side + breathe * 2.2,
        ParamHeadX: 11 + 12 * roll,
        ParamHeadScale: 0.87,
        ParamAngleZ: 8 + 25 * roll,
        ParamAngleY: 0.26,
        ParamRoll: roll,
        ParamPitch: 8 * roll,
        ParamBreath: breathe,
        ParamTail: 0.27 * breathe,
        ParamTailTip: 0.16 * Math.sin(time * 1.65 - 0.52),
        ParamStepFL: -16 - 3 * side,
        ParamStepFR: 33 + 4 * side,
        ParamTiltFL: -38 * roll,
        ParamTiltFR: 48 * roll,
        ParamLiftFL: 6 * side,
        ParamLiftFR: 6 * side,
        ParamEarL: 0.22 * roll,
        ParamEarR: -0.22 * roll
      };
    }
    case "pet": {
      const rub = Math.sin(5.6 * time + .7);

      return {
        ...ambient,
        ParamHeadX: rub * 10 - 3,
        ParamHeadY: 1 + (7 - input.stage) * Math.cos(time * 5.6),
        ParamAngleX: 0.53 * rub,
        ParamAngleY: -0.34,
        ParamAngleZ: rub * 11 - 3,
        ParamBob: -2 * rub,
        ParamEarL: rub * 0.5,
        ParamEarR: -rub * 0.58,
        ParamTail: .08 + .55 * Math.sin(1.8 * wag)
      };
    }
    case "feed": {
      return meal(input, time);
    }
    case "play": {
      return fetchDisc(time);
    }
    case "stretch": {
      const stretch = 0.5 - 0.5 * Math.cos(beat / 3);

      return {
        ParamStretch: 1,
        ParamAngleX: 0.44,
        ParamAngleZ: 4 + 2 * stretch,
        ParamAngleY: 0.4,
        ParamHeadY: 32 + (35 - input.stage) * stretch,
        ParamHeadX: 23 + 9 * stretch,
        ParamHeadScale: 0.85,
        ParamPitch: 14 + 9 * stretch,
        ParamStepFL: 42 + 25 * stretch,
        ParamStepFR: 39 + 25 * stretch,
        ParamStepHL: -21,
        ParamStepHR: -92,
        ParamEarL: -0.45 * stretch,
        ParamEarR: -0.31 * stretch,
        ParamTail: stretch * 0.55 + (0.32 * Math.sin(wag)),
        ParamTailTip: 0.4 * Math.sin(wag - 0.86),
        ParamMouthOpenY: stretch,
        ParamTongue: stretch * 0.38,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0
      };
    }
    default: {
      return idle(time, ambient);
    }
  }
}
