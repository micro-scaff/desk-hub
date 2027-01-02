/** 水豚的浴桶、泡沫和柚子。 */
import type IPart from "../rig/types/IPart";
import joint from "../rig/joints/joint";

/**
 * 让头顶的柚子随呼吸浮动，左右交替升起热气。
 * @param p 当前姿态和道具参数。
 * @param out 当前图层表。
 * @param skull 水豚的头部关节。
 * @returns {void} 无返回值。
 */
export default function toy(p: Record<string, number>, out: Record<string, IPart>, skull: IPart["point"]): void {
  const {
    ParamPlay: bath, ParamBreath: breath
  } = p;

  out.Tub = {
    point: joint(undefined, 128, 197),
    alpha: bath
  };
  out.Foam = {
    point: joint(undefined, 128 + 3 * breath, 196 + 2 * breath),
    alpha: bath
  };
  out.Yuzu = {
    point: joint(skull, -6 + 7 * breath, -80, -14 * breath),
    alpha: bath
  };

  for (const s of [
    "L",
    "R"
  ]) {
    const t = ((p.ParamSteam ?? 0) * .64 + (s === "L" ? 0 : .5)) % 1;

    out[`Steam${s}`] = {
      point: joint(undefined, s === "L" ? 38 : 217, 179 - 34 * t, 9 * breath),
      alpha: bath * Math.sin(t * Math.PI) * .85
    };
  }
}
