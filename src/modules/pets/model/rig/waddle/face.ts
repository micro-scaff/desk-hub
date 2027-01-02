/** 同类身体结构的局部关节和贴图投影，接受独立物种的骨架参数。 */
import type TPetDefinition from "../../../species/TPetDefinition";
import type IPart from "../types/IPart";
import joint from "../joints/joint";
import eyes from "../joints/eyes";

/**
 * 双眼沿脸部弧线向同侧转动，喙尖前伸，冠羽在头顶弹性跟随。
 * @param pet 物种定义。
 * @param out 图层投影表。
 * @param p 关节及着色参数。
 * @returns {void} 无返回值。
 */
export default function face(pet: TPetDefinition<"duck" | "chick" | "penguin">, out: Record<string, IPart>, p: Record<string, number>): void {
  const duck = pet.anatomy === "duck";

  const penguin = pet.anatomy === "penguin";

  const baseY = duck ? 108 : (penguin ? 102 : 118);

  const x = (duck ? 132 : 128) + p.ParamHeadX;

  const skull = joint(undefined, x, baseY + p.ParamHeadY + p.ParamJump, p.ParamAngleZ, p.ParamHeadScale);

  const turn = p.ParamAngleX;

  const fluff = p.ParamFluff;

  const mask: IPart = {
    columns: 9,
    rows: 8,
    point(u, v) {
      const shift = 6 * turn * (1 - (u / 80) ** 2);

      return skull(u * (.96 + .04 * fluff) + shift, v + 3 * p.ParamAngleY * (1 - (v / 68) ** 2));
    }
  };

  out.Base_Head = mask;
  out.Down = mask;
  out.Chest_Mask = {
    ...mask,
    point(u, v) {
      return mask.point(u * (1 - .085 * Math.abs(turn)) + 6 * turn, v);
    }
  };

  for (const type of [
    "Stripes",
    "Patch",
    "Spots"
  ]) {
    out[`Ink_${type}`] = {
      ...mask,
      alpha: p[`Param${type}`],
      point(u, v) {
        return mask.point(u + 4 * p.ParamSeed * (1 - (u / 70) ** 2), v + .045 * u * p.ParamSeed);
      }
    };
  }

  out.Base_Plume = {
    point: joint(skull, -1 + 5 * turn, penguin ? -61 : -58, 8 * p.ParamSpring + 8 * (p.ParamPlume ?? 0), .81 + .19 * fluff)
  };
  out.Plume = out.Base_Plume;
  const facePlane = joint(skull, (penguin ? 17 : 20) * turn, (penguin ? 7 : 6) + 10 * p.ParamAngleY, 0, 1 - .07 * Math.abs(turn));

  eyes(out, p, facePlane, duck ? 35 : (penguin ? 29 : 33));

  for (const side of [
    "L",
    "R"
  ]) {
    const sign = side === "L" ? -1 : 1;

    const far = Math.max(0, sign * turn);

    const cheek = joint(facePlane, sign * (penguin ? 43 : 50) - 7 * turn, 19 - 2 * p.ParamSmile, 0, (penguin ? .82 : 1) - .25 * far);

    out[`Blush${side}`] = {
      alpha: .72 + .28 * p.ParamBlush,
      point(u, v) {
        return cheek(sign * u, v);
      }
    };
    out[`Brow${side}`] = {
      alpha: penguin ? .62 : .93,
      point: joint(facePlane, sign * (penguin ? 27 : 35) - 3 * turn, -24 - 2 * p.ParamSmile, sign * 13 * p.ParamSmile, .87)
    };
  }

  const bill = joint(facePlane, 7 * turn, (duck ? 14 : 10) + 2 * p.ParamAngleY + 2 * Math.abs(turn), 2 * turn);

  const open = p.ParamMouthOpenY;

  out.Nose_Bill = {
    point: bill
  };
  out.Bill = out.Nose_Bill;
  out.Gape = {
    point(u, v) {
      return bill(u, 9 + (v - 9) * (.58 + .54 * open));
    }
  };
  out.Nose_Jaw = out.Gape;
  out.Jaw = out.Gape;
  const bite = p.ParamBite ?? 0;

  const toss = p.ParamToss ?? 0;

  out.Bite = {
    point: joint(bill, pet.motion.feed === "penguin" ? 4 * (1 - toss) : 1, 14 + 6 * bite - 66 * toss, -15 + 30 * bite - 105 * Math.min(1, toss * 3), .62 + .42 * bite + .22 * toss),
    alpha: p.ParamFeed * Math.min(1, bite * 3)
  };
}
