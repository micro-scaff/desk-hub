/** 蜜袋鼯沿枝攀高，左爪握枝，右爪勾住星星再松手。 */

/**
 * 蜜袋鼯沿枝攀高，左爪握枝，右爪勾住星星再松手。
 * @param time 本次动作的有效秒数。
 * @returns 道具轨迹及追视、爪掌动作。
 */
export default function play(time: number): Record<string, number> {
  const t = time % 1.5;

  const cycle = t * Math.PI * 2 / 1.5;

  const climb = .5 - .5 * Math.cos(cycle);

  const reach = Math.min(1, 1.7 * Math.max(0, 1 - ((t - .78) / .33) ** 2) ** 2);

  const pull = 18 * reach * Math.max(0, Math.sin((t - .73) * 9));

  const shift = 3 * Math.sin(cycle * 2) - 6 * reach;

  return {
    ParamPlay: 1,
    ParamBallX: shift,
    ParamBallY: pull,
    ParamReach: reach,
    ParamStep: Math.sin(cycle * 2),
    ParamAngleX: .62,
    ParamAngleY: -.48,
    ParamEyeBallX: .94,
    ParamEyeBallY: -.81 + .025 * pull,
    ParamJump: -34 * climb,
    ParamHeadY: -2 * climb,
    ParamHeadX: 3 * climb,
    ParamBob: 3 * Math.sin(cycle * 2),
    ParamSmile: .88,
    ParamMouthOpenY: .6 * reach,
    ParamAngleZ: -8 * climb,
    ParamEarL: .41 * reach,
    ParamEarR: .25 * reach
  };
}
