/** 小鸭用近侧翼尖拍破泡泡，再等下一颗浮起。 */
import ease from "../../../utils/math/ease";

/**
 * 用同一进度求身体、翅膀和玩具的接触时机。
 * @param time 玩耍经过的秒数。
 * @returns 身体和道具的局部关节值。
 */
export default function play(time: number): Record<string, number> {
  const t = time % 1;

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
