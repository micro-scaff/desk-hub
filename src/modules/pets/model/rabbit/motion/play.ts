/** 兔子叼住草圈偏头抛出，在轨迹末端接住。 */

/**
 * 兔子叼住草圈偏头抛出，在轨迹末端接住。
 * @param stage 成长阶段。
 * @param time 玩耍秒数。
 * @returns 玩具轨迹和身体姿势。
 */
export default function play(stage: number, time: number): Record<string, number> {
  const angle = time * Math.PI * 2;

  const phase = Math.max(0, Math.min(1, (time % 1.6 - .42) / .84));

  const toss = 4 * phase * (1 - phase);

  const away = Math.min(1, toss * 1.86);

  const dip = Math.sin(angle / 1.6) ** 2;

  return {
    ParamPlay: 1,
    ParamBallX: away * away * (3 - 2 * away),
    ParamBallY: 72 * toss ** 2.45 - 38 * away * (1 - away),
    ParamTwirl: phase,
    ParamAngleX: .34 + .48 * toss,
    ParamAngleY: .42 - .88 * toss,
    ParamAngleZ: 7 * dip - 13 * toss,
    ParamHeadY: 8 * dip - 11 * toss,
    ParamEyeBallX: .77 * away,
    ParamEyeBallY: .69 - 1.25 * toss,
    ParamEarL: (.4 - .08 * stage) * dip + .2 * toss,
    ParamEarR: -.19 * dip + .29 * toss,
    ParamSmile: .81,
    ParamMouthOpenY: .22 + .28 * toss,
    ParamLiftFR: 17 * toss,
    ParamStepFR: 14 * toss
  };

}
