/** 同步乌龟头颈伸缩与口部表情。 */
import type IPart from "../../rig/types/IPart";
import joint from "../../rig/joints/joint";
import eyes from "../../rig/joints/eyes";

/**
 * 头部和咽喉共同伸缩，口角与下巴分别跟随咀嚼。
 * @param out 图层投影。
 * @param p 动作和外观参数。
 * @returns {void} 无返回值。
 */
export default function face(out: Record<string, IPart>, p: Record<string, number>): void {
  const x = 162 + p.ParamHeadX;

  const y = 136 + p.ParamHeadY;

  const turn = p.ParamAngleX;

  const skull = joint(undefined, x, y, p.ParamAngleZ, p.ParamHeadScale);

  const head: IPart = {
    rows: 6,
    columns: 8,
    point(u, v) {
      return skull(u + (1 - (u / 74) ** 2) * turn * 5, v + (1 - (v / 63) ** 2) * p.ParamAngleY * 5);
    }
  };

  out.Base_Head = head;
  out.HeadLight = head;
  out.Chest_Jaw = {
    ...head,
    point(u, v) {
      return head.point(u, v + (1 - (u / 74) ** 2) * 0.85 * p.ParamMouthOpenY);
    }
  };

  for (const type of [
    "Patch",
    "Spots",
    "Stripes"
  ]) {
    out[`Ink_Scales${type}`] = {
      ...head,
      alpha: p[`Param${type}`],
      point(u, v) {
        return head.point(u + 5 * p.ParamSeed, v + u * p.ParamSeed * 0.055);
      }
    };
  }

  const mask = joint(skull, 16 * turn, 1 + 8 * p.ParamAngleY, 0, 1 - 0.06 * Math.abs(turn));

  eyes(out, p, mask, 31);

  for (const side of [
    "L",
    "R"
  ]) {
    const s = side === "L" ? -1 : 1;

    const cheek = joint(mask, s * 46 - 8 * turn, 16 - 2 * p.ParamSmile, 0, 1 - 0.19 * Math.max(0, turn * s));

    out[`Cheek${side}`] = {
      alpha: 0.69 + 0.31 * p.ParamBlush,
      point(u, v) {
        return cheek(s * u, v);
      }
    };
    out[`Brow${side}`] = {
      point: joint(mask, s * 32 - 2 * turn, -25 - 2.3 * p.ParamSmile)
    };
  }

  out.Nostrils = {
    point: mask
  };
  const lip = joint(mask, 2 * turn, 20);

  out.Mouth = {
    alpha: Math.min(1, 4 * p.ParamMouthOpenY),
    point(u, v) {
      return lip(u, 2 + (v - 2) * p.ParamMouthOpenY);
    }
  };
  out.Smile = {
    columns: 5,
    point(u, v) {
      return lip(u, v - Math.abs(u) * 0.18 * p.ParamSmile);
    }
  };
  const neck: IPart = {
    rows: 4,
    alpha: 1 - p.ParamRest,
    point(u, v) {
      const t = (35 - v) / 67;

      return [
        154 + u * (0.85 - 0.12 * p.ParamRun) + t * (x - 154),
        164 + v - (5 + 22 * t) * p.ParamReach
      ];
    }
  };

  out.Chest_Throat = neck;
  out.NeckLines = neck;
}
