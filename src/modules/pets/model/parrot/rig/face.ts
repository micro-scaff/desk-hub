/** 鹦鹉头部、冠羽和喙边种子的局部投影。 */
import type IPart from "../../rig/types/IPart";
import joint from "../../rig/joints/joint";
import eyes from "../../rig/joints/eyes";

/**
 * 将冠羽、面罩、眼睛和鸟喙绑定到头部关节。
 * @param out 此帧图层。
 * @param p 外观和动作参数。
 * @returns {void} 无返回值。
 */
export default function face(out: Record<string, IPart>, p: Record<string, number>): void {
  const skull = joint(undefined, 132 + p.ParamHeadX, 101 + p.ParamHeadY + p.ParamJump, p.ParamAngleZ, p.ParamHeadScale);

  const turn = p.ParamAngleX;

  const fluff = p.ParamFluff;

  const shape: IPart = {
    columns: 8,
    rows: 6,
    point(x, y) {
      return skull(x * (0.976 + 0.024 * fluff) + (1 - (x / 76) ** 2) * turn * 8, y + 3 * p.ParamAngleY * (1 - (y / 67) ** 2));
    }
  };

  out.Base_Head = shape;
  out.Plumage = shape;
  out.Chest_Mask = {
    ...shape,
    point(x, y) {
      return shape.point(x * (1 - 0.055 * Math.abs(turn)) + 6 * turn, y);
    }
  };

  for (const type of [
    "Spots",
    "Stripes",
    "Patch"
  ]) {
    out[`Ink_Cap${type}`] = {
      ...shape,
      alpha: p[`Param${type}`],
      point(x, y) {
        return shape.point(x + p.ParamSeed * (1 - (x / 74) ** 2) * 3, y + p.ParamSeed * x * 0.037);
      }
    };
  }

  const plume = joint(skull, -2, -56, -9 * (p.ParamPlume ?? 0) + 9 * p.ParamSpring, 0.77 + fluff * 0.23);

  out.Base_Crown = {
    point: plume
  };
  out.CrownShine = out.Base_Crown;
  const mask = joint(skull, 16 * turn, 9 + 9 * p.ParamAngleY, 0, 1 - 0.08 * Math.abs(turn));

  eyes(out, p, mask, 30);

  for (const side of [
    "L",
    "R"
  ]) {
    const s = side === "L" ? -1 : 1;

    const ear = joint(mask, s * 47 - 8 * turn, 14 - 2 * p.ParamSmile, 0, 1 - 0.21 * Math.max(0, s * turn));

    out[`Ear${side}`] = {
      alpha: 0.85 + 0.15 * p.ParamBlush,
      point(x, y) {
        return ear(s * x, y);
      }
    };
    out[`Brow${side}`] = {
      point: joint(mask, s * 32 - 2 * turn, -24 - 2 * p.ParamSmile)
    };
  }

  const bill = joint(mask, 5 * turn, 1, 2 * turn);

  out.Mandible = {
    point(x, y) {
      return bill(x, 12 + (y - 12) * (0.64 + 0.69 * p.ParamMouthOpenY));
    }
  };
  out.Nose_Bill = {
    point: bill
  };
  out.BillGloss = out.Nose_Bill;
  const bite = p.ParamGrain ?? 0;

  out.Grain = {
    point: joint(bill, 4 + 3 * bite, 18 + 11 * bite, -38 + 56 * bite, 0.55 + 0.55 * bite),
    alpha: p.ParamFeed * Math.min(1, 2 * bite)
  };
}
