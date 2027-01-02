/** 松鼠先后爪蹬地，再把松果抛起，回接时前肢下沉卸力。 */

/**
 * 松鼠先后爪蹬地，再把松果抛起，回接时前肢下沉卸力。
 * @param time 本次动作的有效秒数。
 * @returns 道具轨迹及追视、爪掌动作。
 */
export default function play(time: number): Record<string, number> {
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
