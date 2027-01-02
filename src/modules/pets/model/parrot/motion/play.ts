/** 鹦鹉玩耍时的道具接触和重心变化。 */

/**
 * 翼尖先靠近铜铃，松开后铃铛自由摆动。
 * @param time 本轮动作经过的秒数。
 * @returns 动作和道具的关节值。
 */
export default function play(time: number): Record<string, number> {

  const phase = time % 1;

  const tap = Math.sin(Math.PI * Math.min(1, phase / 0.53)) ** 2;

  const ring = Math.max(0, phase - 0.22);

  const chime = Math.sin(ring * Math.PI * 6) * (1 - ring / 0.78) ** 2;

  return {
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
