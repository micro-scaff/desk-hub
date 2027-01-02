/** 同类身体结构的局部关节和贴图投影，接受独立物种的骨架参数。 */
import type TPetDefinition from "../../../species/TPetDefinition";
import type IPart from "../types/IPart";
import joint from "../joints/joint";
import head from "./head";
import limb from "./limb";
import type TToy from "./TToy";
import tail from "./tail";

/**
 * 合成林地伙伴的躯干、耳尾与四足，玩具和影子保留独立地面原点。
 * @param p 按动作混合后的姿态和外观。
 * @param pet 物种定义。
 * @param toy 本物种的玩具投影与抓握约束。
 * @returns 按图集部件名索引的网格映射。
 */
export default function parts(p: Record<string, number>, pet: TPetDefinition<"ferret" | "fox" | "red-panda">, toy: TToy): Record<string, IPart> {
  const out: Record<string, IPart> = {};

  const root = joint(undefined, 0, p.ParamJump);

  const ferret = pet.anatomy === "ferret";

  const {
    ParamRun: run, ParamRest: rest, ParamStretch: stretch, ParamBreath: breath
  } = p;

  const active = run + stretch;

  const sit = 1 - rest - active;

  const center = (ferret ? 135 : 139) * sit + run * 112 + stretch * 116 + rest * 107;

  const height = 179 * sit + run * (228 - pet.shape.legLength) + stretch * (ferret ? 183 : 171) + rest * 189;

  const torso = joint(root, center + (p.ParamShift ?? 0), height + p.ParamBob, p.ParamPitch);

  const width = pet.shape.bodyLength + active * (ferret ? .36 : .12) + .08 * run + .11 * rest + .06 * p.ParamGrow + .023 * breath;

  const depth = 1 - (ferret ? .51 : .27) * stretch - (ferret ? .19 : .09) * run - .23 * rest + .014 * breath;

  const shape: IPart = {
    columns: 12,
    rows: 6,
    point(x, y) {
      const arch = Math.max(0, 1 - ((x - 18 * (p.ParamFlex ?? 0)) / 65) ** 2) * (p.ParamArch ?? 0);

      return torso(x * width, y * depth - 16 * arch);
    }
  };

  out.Base_Body = shape;
  out.Belly_Body = shape;
  out.Fur = shape;
  out.Chest_Bib = {
    point: joint(torso, 42 * active, -10 + 2 * breath, 0, (ferret ? .81 : .95) + .1 * p.ParamFluff - .25 * active)
  };
  out.Ruff = out.Chest_Bib;
  out.Shadow = {
    point: (x, y) => {
      return [
        128 + (x - 128) * (.88 + .1 * active + .11 * rest + .005 * p.ParamJump),
        y
      ];
    },
    alpha: .89 + .017 * p.ParamJump
  };
  tail(pet, out, p, root);
  const muzzle = head(pet, out, p, root);

  const hold = toy(p, out);

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    limb(pet, id, out, p, root, muzzle, hold);
  }

  return out;
}
