/** 蜜袋鼯的一爪攀枝和另一爪摘星。 */
import type IToy from "../rig/canopy/IToy";
import joint from "../rig/joints/joint";

/** 左爪沿树枝上下交替支撑，右爪探向星星。 */
const toy: IToy = {
  bodyX: 142,
  headX: 111,
  headY: 137,

  /**
   * 躯干沿枝攀升，右掌勾住星星时暂停攀爬摆动。
   * @param p 动作参数。
   * @param fore 是否为前掌。
   * @param sign 近侧为负，远侧为正。
   * @returns 当前肢体的支撑点和握点。
   */
  contact(p, fore, sign) {
    return {
      playX: fore ? 209 + sign * 4 : 151 + sign * 48,
      playY: fore ? 188 - sign * 13 : 222,
      tapX: 200 + p.ParamBallX,
      tapY: 94 + p.ParamBallY - p.ParamJump,
      hipX: fore ? 151 + sign * 10 : 137 + sign * 20,
      bat: fore && sign > 0 ? Math.min(p.ParamReach, p.ParamPlay) : 0,
      offsetY: p.ParamPlay * (p.ParamStep ?? 0) * sign * (fore ? 10 : -8)
    };
  },

  /**
   * 星星随前掌下拉，松手后回到树梢。
   * @param p 当前动作的关节参数。
   * @param result 接收道具的图层表。
   * @returns {void} 无返回值。
   */
  project(p, result) {
    const {
      ParamPlay: alpha, ParamBallX: travel, ParamBallY: lift
    } = p;

    result.Branch = {
      point: joint(undefined, 214, 236),
      alpha
    };
    const star = joint(undefined, 195 + travel, 79 + lift, travel * 2.8, .9);

    result.Star = {
      point: star,
      alpha
    };
    result.Twinkle = {
      point: star,
      alpha: alpha * p.ParamReach
    };
  }
};

export default toy;
