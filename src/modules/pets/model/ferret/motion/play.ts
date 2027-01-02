/** 雪貂双掌始终抓住袋沿，伏身钻入时纸袋跟随肩部起皱。 */

/**
 * 雪貂双掌始终抓住袋沿，伏身钻入时纸袋跟随肩部起皱。
 * @param time 本次动作的有效秒数。
 * @returns 道具轨迹及追视、爪掌动作。
 */
export default function play(time: number): Record<string, number> {
  const angle = time * Math.PI;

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
