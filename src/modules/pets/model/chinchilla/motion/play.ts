/** 龙猫在浴沙中左右蹭动，闭眼后前爪拨沙。 */

/**
 * 龙猫在浴沙中左右蹭动，闭眼后前爪拨沙。
 * @param stage 成长阶段。
 * @param time 玩耍秒数。
 * @returns 玩具轨迹和身体姿势。
 */
export default function play(stage: number, time: number): Record<string, number> {
  const angle = time * Math.PI * 2;

  const sway = Math.sin(angle);

  const shake = Math.sin(angle * 4);

  const puff = sway ** 2;

  const open = Math.max(0, 1 - 2.8 * puff);

  return {
    ParamPlay: 1,
    ParamBallX: time * 1.75,
    ParamRock: 9 * sway,
    ParamBob: 8 * puff,
    ParamPitch: 5 * sway,
    ParamAngleX: -.4 * sway,
    ParamAngleY: .16 + .45 * puff,
    ParamAngleZ: 13 * sway + 2 * shake,
    ParamHeadX: 9 * sway,
    ParamHeadY: 19 * puff + 2 * shake,
    ParamTail: -.56 * sway,
    ParamTailTip: (.62 - stage * .09) * Math.cos(angle),
    ParamEarL: .38 * puff + .23 * shake,
    ParamEarR: .42 * puff - .24 * shake,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamPuff: .37 * puff,
    ParamSmile: .92,
    ParamStepFL: -10 * shake,
    ParamStepFR: 10 * shake,
    ParamLiftFL: -11 * puff,
    ParamLiftFR: -11 * puff
  };
}
