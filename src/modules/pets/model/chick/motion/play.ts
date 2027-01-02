/** 雏鸡蹬地迎向蝴蝶，扑翅缓冲落地。 */

/**
 * 用同一进度求身体、翅膀和玩具的接触时机。
 * @param time 玩耍经过的秒数。
 * @returns 身体和道具的局部关节值。
 */
export default function play(time: number): Record<string, number> {
  const t = time % 1;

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
