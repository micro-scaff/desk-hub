/** 桌面路线临时改变方向时，沿当前步相交换支撑侧。 */
import ease from "../../../utils/math/ease";
import pulse from "./pulse";

type TFrame = Record<string, number>;

/**
 * 每只猫独立保留转身时领先的前掌和后掌，中途经过相同高度时不交换抬脚顺序。
 * @returns 在当前帧叠加转向的函数。
 */
export default function routeTurn(): (p: TFrame, phase: number) => void {
  const sides = [
    "F",
    "H"
  ].map(side => {
    return {
      right: `ParamLift${side}R`,
      left: `ParamLift${side}L`,
      near: `ParamStep${side}R`,
      far: `ParamStep${side}L`,
      width: side === "F" ? 20 : 24,
      moving: ""
    };
  });

  let prior = 0;

  /**
   * 在正面换支点，再朝新方向展开四肢。转身中间允许下一步重新择脚。
   * @param p 本帧参数，含上一段路线上四掌的实际投影。
   * @param phase 由一递减到零的掉头进度。
   * @returns {void} 无返回值。
   */
  function pivot(p: TFrame, phase: number): void {
    const view = Math.sin(p.turn * Math.PI) ** 2;

    const shift = Math.sin(phase * Math.PI) ** 2;

    const carry = pulse(Math.min(phase, 1 - phase), 0, .185, .26, .42);

    const reset = phase > prior || (prior >= .5 && phase < .5);

    for (const pair of sides) {
      const span = pair.width + p[pair.far] - p[pair.near];

      const crossing = 1 - ease((span - 2) / 23);

      if (reset || !carry || !crossing) {
        pair.moving = "";
      }

      if (carry && crossing) {
        pair.moving ||= p[pair.right] > p[pair.left] + 3.5 ? pair.right : pair.left;
        const current = p[pair.moving];

        p[pair.moving] += Math.max(0, 34 - current) * carry * crossing;
      }
    }

    prior = phase;
    p.ParamLiftFR += 9 * view ** 2;
    p.ParamLiftHL += (12 + 18 * p.sprint) * shift;
    p.jump *= 1 - shift;
    p.yaw -= .48 * shift;
  }

  return pivot;
}
