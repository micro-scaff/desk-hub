import type TPetDefinition from "../../species/TPetDefinition";
import face from "./face";
import type IPart from "../rig/IPart";
import joint from "../rig/joint";

/**
 * 计算头部转向、额纹、两侧绒毛与耳尖的回弹。
 * @param parts 本帧部件表。
 * @param p 姿态及毛发参数。
 * @param pet 造型及动作模板。
 * @param root 角色的根关节。
 * @returns {void} 无返回值。
 */
export default function head(parts: Record<string, IPart>, p: Record<string, number>, pet: TPetDefinition<"companion">, root: IPart["point"]): void {
  const dog = pet.anatomy === "dog";

  const {
    ParamAngleX: turn, ParamAngleY: nod, ParamFluff: fluff, ParamRun: run, ParamSeed: seed
  } = p;

  const upright = 1 - p.ParamStretch - p.ParamPlay - p.ParamFeed - p.ParamRest;

  const scale = p.ParamHeadScale * (1 + upright * (dog ? 0.045 : 0.04));

  const skull = joint(root, 133 + p.ParamHeadX, 102 + 6 * (upright - run) + p.ParamHeadY, p.ParamAngleZ, scale);

  const shape: IPart = {
    columns: 9,
    rows: 6,
    point(x, y) {
      const cheek = Math.max(0, 1 - ((y - 18) / 42) ** 2);

      return skull(x * (0.97 + fluff * (0.03 + 0.034 * cheek)) + turn * (1 - (x / 86) ** 2) * 8, y + 4 * nod * (1 - (y / 64) ** 2));
    }
  };

  parts.Base_Head = shape;
  parts.Sheen = shape;
  parts.Chin = {
    ...shape,
    point(x, y) {
      const weight = Math.max(0, 1 - (x / 72) ** 2) * Math.max(0, 1 - (y / 57) ** 2);

      return shape.point(x + (15 * turn + 6 * run) * weight, y + 8 * nod * weight);
    }
  };

  for (const type of [
    "Stripes",
    "Patch",
    "Spots"
  ]) {
    parts[`Ink_Forehead${type}`] = {
      ...shape,
      alpha: p[`Param${type}`],
      point(x, y) {
        const drift = (1 - (x / 76) ** 2) * (5 * turn + 5 * seed);

        return shape.point(x + drift, y + (y + 58) * 0.085 * seed * Math.sin(0.08 * x));
      }
    };
  }

  for (const side of [
    "L",
    "R"
  ]) {
    const s = side === "L" ? -1 : 1;

    const a = 0.26 * p[`ParamEar${side}`] + (dog ? 0.23 : 0.11) * p.ParamSpring;

    const ear: IPart = {
      columns: 4,
      rows: 6,
      point(x, y) {
        const t = (y + 38) / (dog ? 68 : -44);

        // 垂耳随头部转动，远耳收窄，避免眼睛悬在耳朵表面。
        if (dog) {
          const far = Math.max(0, s * turn);

          const dx = (91 - x) * 0.31 * far + 6 + t * a * (35 - 20 * far) - (x - 26) * 0.16 * far * run;

          return skull(s * (x + dx) + turn * 8, y - t * (x - 43) * a + 4 * far);
        }

        const k = s > 0 ? -9 : 15;

        return skull(s * (x + t * a * 39) + turn * 5 + k * run, y + t * (x - 43) * a + (s > 0 ? 6 * run : 0));
      }
    };

    parts[`${dog ? "Ink" : "Base"}_Ear${side}`] = ear;
    parts[`Silk${side}`] = ear;
    parts[`Tuft${side}`] = {
      alpha: fluff,
      point: (x, y) => {
        return shape.point(s * (x - (dog ? 13 : 0)), y);
      }
    };
  }

  face(parts, p, pet, skull);
}
