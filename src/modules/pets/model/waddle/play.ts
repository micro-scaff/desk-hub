import type TKind from "../TKind";
import ease from "../ease";

/**
 * 小鸭用翅膀拍破泡泡，小鸡蹦起来追蝴蝶，企鹅伏在冰上顶雪球。
 * @param kind 物种。
 * @param time 玩耍经过的秒数。
 * @returns 身体、视线、接触时机及对应玩具的轨迹参数。
 */
export default function play(kind: TKind<"waddle">, time: number): Record<string, number> {
  const t = time % 1;

  if (kind === "duck") {
    const fan = Math.sin(t * Math.PI * 4);

    const reach = Math.max(0, 1 - ((t - .58) / .28) ** 2) ** 2;

    const burst = ease((t - .6) / .07);

    const float = ease((t + .08) / .72);

    const flap = 7 + 8 * fan;

    return {
      ParamPlay: 1,
      ParamHeadX: 9 * reach,
      ParamHeadY: 5 * fan,
      ParamAngleX: .62,
      ParamAngleZ: 5 * fan,
      ParamEyeBallX: .85,
      ParamEyeBallY: 1 - .57 * float,
      ParamPitch: -3 * reach,
      ParamReach: reach,
      ParamWing: flap + 22 * reach,
      ParamFan: -8 + 20 * reach,
      ParamMouthOpenY: .86 * reach,
      ParamFloat: float,
      ParamBurst: burst,
      ParamSpray: Math.min(1, burst * 2) * (1 - ease((t - .74) / .21)),
      ParamBubble: (1 - burst) + ease((t - .82) / .18),
      ParamReform: ease((t - .74) / .06)
    };
  }

  if (kind === "chick") {
    const hop = Math.max(0, 1 - ((t - .5) / .24) ** 2);

    const flap = Math.sin(8 * Math.PI * t);

    const low = Math.max(0, 1 - ((t - .5) / .44) ** 2);

    const reach = Math.max(0, 1 - (Math.max(0, Math.abs(t - .5) - .033) / .157) ** 2) ** 2;

    return {
      ParamPlay: 1,
      ParamJump: -20 * hop,
      ParamBob: 3 * Math.sin(2 * Math.PI * t) ** 6,
      ParamHeadX: 3 + 17 * hop,
      ParamHeadY: 4 - 2 * flap,
      ParamHeadScale: 1 - .06 * hop,
      ParamAngleX: .57 + .31 * hop,
      ParamAngleZ: -10 + 9 * hop,
      ParamEyeBallX: .87,
      ParamEyeBallY: 1.44 * low - .78,
      ParamWing: 9 + 43 * hop + 7 * flap,
      ParamPlume: flap,
      ParamMouthOpenY: .62 * reach,
      ParamVisit: reach,
      ParamFlight: low,
      ParamFlutter: Math.sin(16 * Math.PI * t),
      ParamBank: flap
    };
  }

  const phase = (time % 2) / 2;

  const slide = ease(phase / .26) * ease((1 - phase) / .23);

  const shove = Math.max(0, 1 - ((phase - .42) / .19) ** 2) ** 2;

  const wave = Math.sin(phase * 8 * Math.PI);

  const spray = Math.max(0, 1 - ((phase - .54) / .11) ** 2);

  return {
    ParamPlay: 1,
    ParamSlide: slide,
    ParamPitch: 5 * slide,
    ParamBob: -7 * slide,
    ParamShift: -8 * slide,
    ParamHeadX: slide * (27 + 24 * shove),
    ParamHeadY: slide * (66 + 10 * shove),
    ParamHeadScale: 1 - .26 * slide,
    ParamAngleX: .62 + .3 * slide,
    ParamAngleZ: 6 * slide - 7 * shove,
    ParamEyeBallX: .84,
    ParamEyeBallY: .84 - .38 * shove,
    ParamWing: 12 + 51 * slide,
    ParamFan: 11 * wave,
    ParamLiftL: (20 + 7 * wave) * slide,
    ParamLiftR: (20 - 7 * wave) * slide,
    ParamRoll: shove,
    ParamSnow: spray
  };
}
