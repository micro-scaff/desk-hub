/** 狐狸抬右掌触碰飘落的枫叶，影子随落叶下沉加深。 */
import type TToy from "../rig/forest/TToy";
import joint from "../rig/joints/joint";

/**
 * 狐狸抬右掌触碰飘落的枫叶，影子随落叶下沉加深。
 * @param p 当前动作的关节参数。
 * @param out 接收玩具与阴影的图层表。
 * @returns 前掌握点、掌心朝向和后足支撑间距。
 */
const toy: TToy = (p, out) => {
  const alpha = p.ParamPlay;

  const fall = p.ParamFall ?? 0;

  const sway = p.ParamFlutter ?? 0;

  const x = 217 + 5 * fall + 5 * sway;

  const y = 153 + 34 * fall + 5 * sway;

  out.LeafShadow = {
    point: joint(undefined, x, 239, 0, .65 + .32 * fall),
    alpha: alpha * (.39 + .54 * fall)
  };
  out.Leaf = {
    point: joint(undefined, x, y, 46 * sway - 26 + 84 * fall),
    alpha
  };

  return {
    spread: 6,
    rightOnly: true,
    angle: 36,
    showPads: true,

    /**
     * 爪尖追随叶柄。
     * @returns 枫叶上的接触点。
     */
    point() {
      return [
        x - 20,
        y + 6
      ];
    }
  };
};

export default toy;
