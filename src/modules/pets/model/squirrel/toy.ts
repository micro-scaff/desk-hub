/** 松鼠的双掌抛接和松果投影。 */
import type IToy from "../rig/canopy/IToy";
import joint from "../rig/joints/joint";

/** 抛接时压低肩线，双掌从胸前向外展开。 */
const toy: IToy = {
  bodyX: 133,
  headX: 137,
  headY: 129,

  /**
   * 双掌向外抛松果，落回胸前时同时收拢。
   * @param p 动作参数。
   * @param fore 是否为前掌。
   * @param sign 近侧为负，远侧为正。
   * @param seatedHipX 坐姿下的肩髋横坐标。
   * @returns 当前肢体的支撑点和握点。
   */
  contact(p, fore, sign, seatedHipX) {
    return {
      playX: fore ? 134 + 17 * sign : 135 + 44 * sign,
      playY: fore ? 198 : 226,
      tapX: 155 + sign * 31,
      tapY: 178 - sign * 8,
      hipX: seatedHipX - 12,
      bat: fore ? Math.min(p.ParamReach, p.ParamPlay) : 0,
      offsetY: 0
    };
  },

  /**
   * 松果离手旋转，影子随高度缩小。
   * @param p 当前动作的关节参数。
   * @param result 接收道具的图层表。
   * @returns {void} 无返回值。
   */
  project(p, result) {
    const {
      ParamPlay: alpha, ParamBallX: travel, ParamBallY: lift
    } = p;

    const center = 134 + travel;

    result.PineCone = {
      point: joint(undefined, center, 194 + p.ParamJump - lift, 360 * (p.ParamSpin ?? 0), .92),
      alpha
    };
    result.ConeShadow = {
      point: joint(undefined, center, 239, 0, 1 - .0042 * lift),
      alpha: alpha * (.8 - .005 * lift)
    };
  }
};

export default toy;
