/** 狐狸盯住飘落的枫叶，压肩起跳，右爪伸向叶柄后缓冲落地。 */
import pulse from "../../../utils/math/pulse";

/**
 * 狐狸盯住飘落的枫叶，压肩起跳，右爪伸向叶柄后缓冲落地。
 * @param time 本次动作的有效秒数。
 * @returns 道具轨迹及追视、爪掌动作。
 */
export default function play(time: number): Record<string, number> {
  const angle = time * Math.PI;

  const t = time % 1;

  const hop = Math.max(0, 1 - ((t - .44) / .22) ** 2);

  const crouch = pulse(t, 0, .15, .15, .24) + .8 * pulse(t, .63, .73, .73, .95);

  const reach = 1 - Math.cos(Math.PI * Math.min(1, Math.max(0, (time % 1 - .16) / .52))) ** 4;

  const sweep = (1 - Math.cos(2 * angle - .84 * Math.PI)) * .5;

  return {
    ParamReach: reach,
    ParamJump: -31 * hop,
    ParamHeadY: 14 * crouch + 13,
    ParamHeadX: -10 + 9 * reach,
    ParamBob: 10 * crouch,
    ParamAngleX: .63,
    ParamAngleZ: 3 * Math.sin(2 * angle),
    ParamLiftFL: 11 * hop,
    ParamLiftHR: 7 * hop,
    ParamLiftHL: 5 * hop,
    ParamFlutter: Math.sin(4 * angle),
    ParamFall: sweep,
    ParamHeadScale: .95,
    ParamSmile: 1,
    ParamEyeBallX: .96,
    ParamEyeBallY: .82 - sweep,
    ParamEarR: -.34 * hop,
    ParamEarL: -.27 * hop
  };
}
