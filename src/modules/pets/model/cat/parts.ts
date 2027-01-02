/** 奶糖独立骨架的动作参数、外观选项与透明网格装配。 */
import type IPart from "../rig/types/IPart";
import ambient from "./motion/ambient";
import skeleton from "./rig/skeleton";
import torso from "./rig/torso";
import head from "./face/head";
import limb from "./rig/limb";
import tail from "./rig/tail";

/**
 * 初始布局与逐帧求解共用同一组网格，图集层级决定遮挡顺序。
 * @param input 当前动作和外观的合成值。
 * @param stage 选用的成长阶段。
 * @returns 当前姿态的图层索引。
 */
export default function parts(input: Record<string, number>, stage: 0 | 1 | 2): Record<string, IPart> {
  const p = {
    ...ambient(0, stage),
    pattern: 0,
    strength: .68,
    fluff: 1,
    colored: 0,
    dye: 0,
    seed: 0,
    ...input
  };

  const rig = skeleton(p, stage);

  const out: Record<string, IPart> = {};

  torso(out, rig);

  for (const id of [
    "HL",
    "FL",
    "HR",
    "FR"
  ]) {
    limb(out, rig, id);
  }

  head(out, rig);
  tail(out, rig);

  for (const [
    id,
    part
  ] of Object.entries(out)) {
    if ((/Upper$|Lower$|Tail$|Tip$|Lid[01]$|^resting|^ear|^brow|^(?:face|body|back|belly|soft)$/u).test(id)) {
      out[`${id}Dye`] = {
        ...part,
        alpha: (part.alpha ?? 1) * p.dye
      };
    }
  }

  return out;
}
