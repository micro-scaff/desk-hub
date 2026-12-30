/**
 * 蜜袋鼯两步攀高，伸爪拉下星星再松手回落。松鼠起跳把松果抛到侧上方，再双掌接回。
 * @param glider 是否攀援。
 * @param time 玩耍秒数。
 * @returns 玩耍中的头身、四肢、道具参数。
 */
export default function play(glider: boolean, time: number): Record<string, number> {
  if (glider) {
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

  const t = time % 1.36;

  const toss = Math.max(0, Math.min(1, (t - .27) / .85));

  const air = 4 * toss * (1 - toss);

  const jump = Math.max(0, 1 - ((t - .35) / .18) ** 2);

  const crouch = Math.max(0, 1 - ((t - .14) / .1) ** 2);

  const catchLoad = Math.max(0, 1 - ((t - 1.17) / .16) ** 2) ** 2;

  const lift = 108 * air ** 1.53;

  const hands = Math.min(1, air * 2);

  return {
    ParamPlay: 1,
    ParamBallX: 76 * hands * hands * (3 - 2 * hands) + 8 * air,
    ParamBallY: lift,
    ParamSpin: toss * toss * (3 - 2 * toss),
    ParamAngleX: .65 * air,
    ParamAngleY: .41 - .93 * air,
    ParamEyeBallX: .96 * hands,
    ParamEyeBallY: .93 - 1.86 * air,
    ParamJump: -23 * jump,
    ParamBob: 7 * crouch + 5 * catchLoad,
    ParamHeadY: 9 * crouch + 6 * catchLoad - 7 * air,
    ParamHeadX: -4 + 4 * air,
    ParamReach: Math.min(1, air * 2.75),
    ParamStepHL: -6 * jump,
    ParamStepHR: 6 * jump,
    ParamSmile: .9,
    ParamMouthOpenY: .56 * air,
    ParamAngleZ: -5 * air,
    ParamEarL: .31 * jump,
    ParamEarR: .19 * catchLoad
  };
}
