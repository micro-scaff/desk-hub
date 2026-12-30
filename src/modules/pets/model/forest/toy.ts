import type IPart from "../rig/IPart";
import joint from "../rig/joint";
import type TKind from "../TKind";

/**
 * 投影玩具并返回前掌握点。握点与道具使用同一局部坐标系。
 * @param kind 角色物种。
 * @param p 动作参数。
 * @param out 待写入的图层表。
 * @returns 左、右掌在模型中的目标坐标。
 */
export default function toy(kind: TKind<"forest">, p: Record<string, number>, out: Record<string, IPart>): (sign: number) => [number, number] {
  const alpha = p.ParamPlay;

  if (kind === "ferret") {
    const dive = p.ParamDive ?? 0;

    const crease = p.ParamCrinkle ?? 0;

    const bag: IPart = {
      rows: 6,
      columns: 8,
      alpha,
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

    return s => {
      return bag.point(s * (46 + 6 * dive), 2 + 4 * dive);
    };
  }

  if (kind === "fox") {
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

    return () => {
      return [
        x - 20,
        y + 6
      ];
    };
  }

  const lean = p.ParamLean ?? 0;

  const hug = p.ParamHug ?? 0;

  const teddy = joint(undefined, 139 + 9 * lean, 198 - 34 * hug, 10 * lean, .86 - .08 * hug);

  out.Plush = {
    point: teddy,
    alpha
  };

  return s => {
    return teddy(s * (34 - 7 * hug), 16 - 8 * hug);
  };
}
