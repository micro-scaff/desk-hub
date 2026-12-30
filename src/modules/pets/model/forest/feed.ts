import poseFrame from "@/shared/avatar/poseFrame";

import type TKind from "../TKind";

/**
 * 进食周期内，雪貂甩头撕肉，狐狸低头舔果，小熊猫转动嫩竹细嚼。
 * @param kind 进食的物种。
 * @param time 动作经过秒数。
 * @returns 吞咽、撕咬和食物转动参数。
 */
export default function feed(kind: TKind<"forest">, time: number): Record<string, number> {
  const {
    nod, lick
  } = poseFrame("feed", time);

  const swallow = Math.min(1, Math.max(0, (.78 - nod) / .21));

  const active = 1 - swallow;

  if (kind === "fox") {
    const sweep = Math.cos(time * Math.PI / .8) * active;

    const lap = (1 - (1 - lick) ** 2) * active;

    return {
      ParamHeadX: 8 * sweep,
      ParamHeadY: active * (26 + 11 * lap) - 5 * swallow,
      ParamAngleZ: 8 * sweep,
      ParamAngleY: .69 * active - .22 * swallow,
      ParamTongue: lap,
      ParamMouthOpenY: lap * .9,
      ParamEyeBallX: -.67 * sweep,
      ParamEyeBallY: .97,
      ParamEyeLOpen: 1 - lick,
      ParamEyeROpen: 1 - lick,
      ParamEarL: .42 * lick,
      ParamEarR: .46 * lick
    };
  }

  const angle = time * Math.PI * 2;

  const ferret = kind === "ferret";

  const bite = active * (.5 - .5 * Math.cos(angle * (ferret ? 2.34 : 2.9)));

  const tug = ferret ? bite * Math.sin(angle * 1.17) : 0;

  const spin = ferret ? -13 * tug : 11 * active * Math.sin(angle * 1.15);

  return {
    ParamHeadY: 7 + (ferret ? -6 : 4) * bite - 10 * swallow,
    ParamHeadX: 12 * tug,
    ParamAngleZ: 10 * tug + spin * .19,
    ParamAngleY: .45 - .64 * swallow,
    ParamLower: 17 * swallow,
    ParamTwist: spin,
    ParamMouthOpenY: .94 * bite,
    ParamEyeBallY: .89,
    ParamEyeLOpen: active - .66 * Math.abs(tug),
    ParamEyeROpen: active - .66 * Math.abs(tug),
    ParamEarL: .21 * bite + .3 * tug,
    ParamEarR: .26 * swallow - .3 * tug
  };
}
