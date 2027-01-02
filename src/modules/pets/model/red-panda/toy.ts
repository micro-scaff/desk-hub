/** 小熊猫举起布偶时，双掌从两侧收拢到布偶腰间。 */
import type TToy from "../rig/forest/TToy";
import joint from "../rig/joints/joint";

/**
 * 小熊猫举起布偶时，双掌从两侧收拢到布偶腰间。
 * @param p 当前动作的关节参数。
 * @param out 接收玩具与阴影的图层表。
 * @returns 前掌握点、掌心朝向和后足支撑间距。
 */
const toy: TToy = (p, out) => {
  const alpha = p.ParamPlay;

  const lean = p.ParamLean ?? 0;

  const hug = p.ParamHug ?? 0;

  const teddy = joint(undefined, 139 + 9 * lean, 198 - 34 * hug, 10 * lean, .86 - .08 * hug);

  out.Plush = {
    point: teddy,
    alpha
  };

  return {
    spread: 12,

    /**
     * 握点跟随布偶的倾角和举起高度。
     * @param sign 左掌为负，右掌为正。
     * @returns 布偶侧边的接触点。
     */
    point(sign) {
      return teddy(sign * (34 - 7 * hug), 16 - 8 * hug);
    }
  };
};

export default toy;
