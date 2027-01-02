/** 小龟进食时的道具接触和重心变化。 */

/**
 * 伸颈咬住菜叶，闭眼咀嚼后回落。
 * @param time 本轮动作经过的秒数。
 * @param stage 成长阶段，用于补偿头部比例。
 * @returns 动作和道具的关节值。
 */
export default function feed(time: number, stage: number): Record<string, number> {
  const beat = time * 2 * Math.PI;

  const eat = (1 + Math.cos(beat / 1.54)) * 0.5;

  const chew = (1 + Math.cos(beat * 3 / 1.54)) * 0.5;

  const lid = Math.min(1, Math.max(0, (0.92 - eat) * 7));

  const open = lid * lid * (3 - 2 * lid);

  return {
    ParamFeed: 1,
    ParamHeadX: 8 + 5 * eat,
    ParamHeadY: 7 + 37 * eat + 1.6 * stage,
    ParamHeadScale: 0.87,
    ParamAngleY: 0.68 * eat,
    ParamAngleZ: 3 * eat,
    ParamEyeBallY: 0.98,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamMouthOpenY: 0.1 + 0.65 * chew + 0.25 * eat,
    ParamBite: chew * eat
  };
}
