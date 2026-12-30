import poseFrame from "@/shared/avatar/poseFrame";

import type TKind from "../TKind";

/**
 * 雪貂钻纸袋，狐狸扑枫叶，小熊猫捧起布偶后抱紧。
 * @param kind 玩耍的物种。
 * @param time 已经过的秒数。
 * @returns 身体、视线及各自道具的动态参数。
 */
export default function play(kind: TKind<"forest">, time: number): Record<string, number> {
  const angle = time * Math.PI;

  if (kind === "ferret") {
    const dive = (.5 - .5 * Math.cos(angle * 2)) ** 2;

    const glance = Math.sin(angle);

    const blink = Math.max(0, 1 - 4 * dive);

    return {
      ParamHeadY: -10 + 69 * dive,
      ParamHeadX: 18 * glance * (1 - dive),
      ParamAngleY: .44 * dive,
      ParamAngleX: .72 * glance,
      ParamAngleZ: 8 * glance,
      ParamHeadScale: 1 - .1 * dive,
      ParamEarL: .66 * dive,
      ParamEarR: .62 * dive,
      ParamEyeLOpen: blink,
      ParamEyeROpen: blink,
      ParamEyeBallX: Math.sin(angle + .57),
      ParamTail: Math.sin(angle * 5),
      ParamBob: 4 * dive,
      ParamDive: dive,
      ParamCrinkle: dive * Math.sin(13 * angle),
      ParamReach: 1
    };
  }

  if (kind === "fox") {
    const m = poseFrame("play", time);

    const reach = 1 - Math.cos(Math.PI * Math.min(1, Math.max(0, (time % 1 - .16) / .52))) ** 4;

    const sweep = (1 - Math.cos(2 * angle - .84 * Math.PI)) * .5;

    return {
      ParamReach: reach,
      ParamJump: -31 * m.hop,
      ParamHeadY: 14 * m.crouch + 13,
      ParamHeadX: -10 + 9 * reach,
      ParamBob: 10 * m.crouch,
      ParamAngleX: .63,
      ParamAngleZ: 3 * Math.sin(2 * angle),
      ParamLiftFL: 11 * m.hop,
      ParamLiftHR: 7 * m.hop,
      ParamLiftHL: 5 * m.hop,
      ParamFlutter: Math.sin(4 * angle),
      ParamFall: sweep,
      ParamHeadScale: .95,
      ParamSmile: 1,
      ParamEyeBallX: .96,
      ParamEyeBallY: .82 - sweep,
      ParamEarR: -.34 * m.hop,
      ParamEarL: -.27 * m.hop
    };
  }

  const hug = (.5 - .5 * Math.cos(angle)) ** 1.7;

  const lean = Math.sin(2 * angle);

  return {
    ParamReach: 1,
    ParamHug: hug,
    ParamLean: lean,
    ParamBob: -8 * hug,
    ParamPitch: 4 * lean,
    ParamHeadX: -8 * lean,
    ParamHeadY: 6 - 18 * hug,
    ParamAngleZ: -7 * lean,
    ParamAngleY: .42,
    ParamEyeBallY: .86,
    ParamEyeLOpen: Math.min(1, 4 * (1 - hug)),
    ParamEyeROpen: Math.min(1, 4 * (1 - hug)),
    ParamSmile: hug,
    ParamEarL: .51 * hug,
    ParamEarR: .49 * hug
  };
}
