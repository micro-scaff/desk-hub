import face from "./face";
import type IPart from "./IPart";
import joint from "./joint";

/**
 * 计算头部转向、额纹、两侧绒毛与耳尖的回弹。
 * @param parts 本帧部件表。
 * @param p 姿态及毛发参数。
 * @param dog 是否使用垂耳。
 * @param root 角色的根关节。
 * @returns {void} 无返回值。
 */
export default function head(parts: Record<string, IPart>, p: Record<string, number>, dog: boolean, root: IPart["point"]): void {
  const {
    ParamAngleX: turn, ParamAngleY: nod, ParamFluff: fluff, ParamRun: run, ParamSeed: seed
  } = p;

  const skull = joint(root, 134 + p.ParamHeadX, 102 + p.ParamHeadY, p.ParamAngleZ, p.ParamHeadScale);

  const shape: IPart = {
    columns: 9,
    rows: 6,
    point(x, y) {
      return skull(x * (0.961 + 0.039 * fluff) + turn * (1 - (x / 86) ** 2) * 7, y + 3 * nod * (1 - (y / 64) ** 2));
    }
  };

  parts.Base_Head = shape;
  parts.Sheen = shape;

  for (const type of [
    "Stripes",
    "Patch",
    "Spots"
  ]) {
    parts[`Ink_Forehead${type}`] = {
      ...shape,
      alpha: p[`Param${type}`],
      point(x, y) {
        return shape.point(x + (1 - (x / 86) ** 2) * (turn + seed * 6), y + (y + 58) * 0.115 * seed * Math.sin(0.08 * x));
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

          const dx = (94 - x) * 0.29 * far + 4 + t * a * (39 - 20 * far);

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
        return skull(s * (x - (dog ? 13 : 0)), y);
      }
    };
  }

  face(parts, p, dog, skull);
}
