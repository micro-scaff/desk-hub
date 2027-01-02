/** 小龟玩耍时的道具接触和重心变化。 */

/**
 * 先探颈顶球，球回落时收颈追视。
 * @param time 本轮动作经过的秒数。
 * @param stage 成长阶段，用于补偿头部比例。
 * @returns 动作和道具的关节值。
 */
export default function play(time: number, stage: number): Record<string, number> {

  const t = time % 2;

  // 下巴靠近球的左上沿时先蹭一下，球离开后收颈，目光继续跟随。
  const push = Math.sin(Math.min(1, t / 0.83) * Math.PI) ** 2;

  const kick = Math.min(1, Math.max(0, (t - 0.39) / 0.65));

  const back = Math.max(0, (t - 1.04) / 0.96);

  const roll = kick * (2 - kick) - back * back * (3 - 2 * back);

  return {
    ParamPlay: 1,
    ParamBallX: roll,
    ParamBallY: Math.max(0, 1 - ((t - 0.64) / 0.18) ** 2),
    ParamHeadScale: 0.83,
    ParamHeadX: -7 + 23 * push + 4 * roll,
    ParamHeadY: 4 + (17 + 2 * stage) * push,
    ParamAngleZ: 5 + 6 * push + 4 * roll,
    ParamAngleY: 0.64,
    ParamAngleX: 0.48 + 0.16 * push,
    ParamEyeBallX: 0.7 + 0.27 * roll,
    ParamEyeBallY: 0.85,
    ParamSmile: 0.86,
    ParamPitch: 3 * push
  };
}
