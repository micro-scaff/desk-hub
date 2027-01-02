/** 雪貂的两只前掌跟随纸袋上沿起伏。 */
import type IPart from "../rig/types/IPart";
import type TToy from "../rig/forest/TToy";

/**
 * 雪貂的两只前掌跟随纸袋上沿起伏。
 * @param p 当前动作的关节参数。
 * @param out 接收玩具与阴影的图层表。
 * @returns 前掌握点、掌心朝向和后足支撑间距。
 */
const toy: TToy = (p, out) => {
  const alpha = p.ParamPlay;

  const dive = p.ParamDive ?? 0;

  const crease = p.ParamCrinkle ?? 0;

  const bag: IPart = {
    rows: 6,
    columns: 8,
    alpha,

    /**
     * 纸袋底部固定，上沿随钻入动作与挤压程度变化。
     * @param x 纸袋内的横坐标。
     * @param y 自袋口向下的纵坐标。
     * @returns 变形后的贴图坐标。
     */
    point(x, y) {
      const top = 1 - y / 82;

      return [
        135 + x * (1 + .045 * dive * top),
        157 + y + top * (4 * dive + 3 * crease * Math.sin(.075 * x))
      ];
    }
  };

  out.Bag = bag;
  out.BagBack = bag;

  return {
    spread: 6,

    /**
     * 让两只前掌贴着袋口。
     * @param sign 左掌为负，右掌为正。
     * @returns 袋口上的握点。
     */
    point(sign) {
      return bag.point(sign * (46 + 6 * dive), 2 + 4 * dive);
    }
  };
};

export default toy;
