/** 豚鼠左右往返弹跳，在跃过雏菊时摆动后腿。 */
import pulse from "../../../utils/math/pulse";

/**
 * 豚鼠左右往返弹跳，在跃过雏菊时摆动后腿。
 * @param time 玩耍秒数。
 * @returns 玩具轨迹和身体姿势。
 */
export default function play(time: number): Record<string, number> {
  const t = time % 1;

  const crouch = pulse(t, 0, .15, .15, .24) + .8 * pulse(t, .63, .73, .73, .95);

  const hop = Math.max(0, 1 - ((t - .44) / .265) ** 2);

  const turn = .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, (t - .274) / .332)));

  const side = time % 2 < 1 ? 1 : -1;

  return {
    ParamPlay: 1,
    ParamJump: -68 * hop,
    ParamAcross: 49 * side * (2 * turn - 1),
    ParamBob: 6 * crouch,
    ParamPitch: 9 * hop * side,
    ParamAngleX: side * .58 * (1 - 2 * turn),
    ParamAngleY: .4 - .59 * hop,
    ParamAngleZ: 12 * hop * side,
    ParamHeadY: 6 * crouch - 7 * hop,
    ParamEarL: .92 * hop,
    ParamEarR: .49 * hop,
    ParamStepHL: -10 * hop,
    ParamStepHR: 10 * hop,
    ParamLiftFL: 13 * hop,
    ParamLiftFR: 20 * hop,
    ParamTiltFL: -17 * hop,
    ParamTiltFR: 23 * hop,
    ParamEyeBallX: side * .92 * (1 - 2 * turn),
    ParamEyeBallY: .94,
    ParamSmile: .92,
    ParamMouthOpenY: .75 * hop
  };
}
