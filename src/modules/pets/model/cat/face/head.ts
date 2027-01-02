/** 将耳根、眉弓、眼眶和口鼻绑定到同一头部透视网格。 */
import type IPart from "../../rig/types/IPart";
import type skeleton from "../rig/skeleton";
import orbits from "./orbits.json" with { type: "json" };
import features from "./features";
import eyes from "./eyes";
import mouth from "./mouth";

/**
 * 随颅骨旋转，远侧五官产生轻微透视收缩。
 * @param out 绘制层。
 * @param rig 本帧关节及动作。
 * @returns {void} 无返回值。
 */
export default function head(out: Record<string, IPart>, rig: ReturnType<typeof skeleton>): void {
  const {
    face, stage, p
  } = rig;

  const {
    origin, scale
  } = features[stage];

  // 走动时让鼻梁转向前方，耳根仍随颅骨；原地掉头的中间帧收回到正面。
  const turn = p.yaw * 8 + p.walk * 7.8 - rig.frontView * 8;

  const project: IPart["point"] = (x, y) => {
    const depth = Math.max(0, 1 - (x * x + y * y) / 990);

    return face(x * scale + turn * depth, y * scale + (p.pitch * 5 - turn * .24) * depth);
  };

  out.face = {
    columns: 15,
    rows: 13,
    point: project
  };
  out.nose = {
    point: project
  };

  const regions = orbits[stage].entries();

  for (const [
    index,
    orb
  ] of regions) {
    const cx = (orb.x - origin[0]) / 10;

    const cy = (orb.y - origin[1]) / 10;

    const side = index === 0 ? -1 : 1;

    const ear = index ? p.earL : p.earR;

    const open = index ? p.eyeL : p.eyeR;

    out[`ear${index}`] = {
      columns: 5,
      rows: 5,
      point(x, y) {
        const amount = Math.min(1, Math.max(0, (-y + cy - 6) / 16));

        return project(x + amount * ear * 7, y + amount * Math.abs(ear) * 3);
      }
    };
    out[`brow${index}`] = {
      point(x, y) {
        return project(x, y + (1 - open) * 1.2 - .45 * p.pitch);
      }
    };
    eyes(out, rig, index);
    out[`blush${index}`] = {
      alpha: .58 * p.blush,
      point(x, y) {
        return project(cx + (x - .5) * 13 + side * 2, cy + 2 + y * 7);
      }
    };
  }

  mouth(out, rig);
}
