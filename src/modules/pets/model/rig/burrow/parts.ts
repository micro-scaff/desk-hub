/** 同类身体结构的局部关节和贴图投影，接受独立物种的骨架参数。 */
import type TPetDefinition from "../../../species/TPetDefinition";
import type IPart from "../types/IPart";
import joint from "../joints/joint";
import eyes from "../joints/eyes";
import legs from "./legs";

/**
 * 计算短足伙伴的躯干、软刺、耳鼻和道具。头部与食物共用口鼻局部坐标。
 * @param p 动作和外观参数。
 * @param pet 物种定义。
 * @param toy 该物种独有的玩具图层装配方法。
 * @returns 按图集部件名索引的变形。
 */
export default function parts(
    p: Record<string, number>,
    pet: TPetDefinition<"hedgehog" | "capybara">,
    toy: (pose: Record<string, number>, parts: Record<string, IPart>, skull: IPart["point"]) => void
): Record<string, IPart> {
  const out: Record<string, IPart> = {};

  const spiny = pet.anatomy === "hedgehog";

  const curl = p.ParamCurl ?? 0;

  const run = p.ParamRun;

  const side = run + p.ParamStretch;

  const grow = p.ParamGrow;

  const breath = p.ParamBreath;

  const body = joint(undefined, 128 - 25 * side + 6 * run, 171 + p.ParamBob + 18 * p.ParamRest, p.ParamPitch);

  const width = .9 + .23 * side - .1 * run + .07 * grow + .014 * breath;

  const trunk: IPart = {
    rows: 5,
    alpha: Math.max(0, 1 - curl * 1.4),
    point(x, y) {
      const lower = spiny ? (18 * p.ParamStretch + 8 * run) * Math.max(0, 1 - y / 50) : 0;

      return body(x * width + lower, y * (1 - .22 * side - .25 * p.ParamRest) + lower + .22 * side * x * p.ParamReach);
    }
  };

  out.Shadow = {
    point: joint(undefined, 128, 237, 0, .91 + .07 * side + .01 * breath)
  };
  out.Base_Body = trunk;
  out.Belly_Body = trunk;
  out.BodyLight = trunk;

  if (spiny) {
    const wobble = run * p.ParamBob;

    const back = joint(undefined, 126 - 28 * side, 132 + 12 * p.ParamStretch + 2 * run + 11 * curl + breath * 2 + wobble, 4 * breath * curl + .7 * wobble, .94 + .04 * p.ParamFluff + .01 * breath);

    const coat: IPart = {
      rows: 8,
      columns: 8,
      point(x, y) {
        return back(x * (1 - .12 * side), y * (1 - .22 * p.ParamStretch - .16 * run));
      }
    };

    out.Base_Quills = coat;
    out.Tip_Quills = coat;
    out.QuillLight = coat;
  }

  legs(out, p, spiny);
  const scale = p.ParamHeadScale * (1 - .35 * curl - .12 * p.ParamStretch - .07 * p.ParamRest);

  const x = 130 + p.ParamHeadX + 26 * run + 34 * p.ParamStretch;

  const y = 127 + p.ParamHeadY + 4 * run + 14 * p.ParamStretch + p.ParamBob + 8 * grow;

  const skull = joint(undefined, x, y, p.ParamAngleZ, scale);

  const head: IPart = {
    point: skull
  };

  out.Base_Head = head;
  out.Chest_Mask = head;
  out.HeadLight = head;
  out.Base_Cowlick = {
    point: joint(skull, 0, spiny ? -56 : -65),
    alpha: p.ParamFluff
  };

  for (const s of [
    "L",
    "R"
  ]) {
    const sign = s === "L" ? -1 : 1;

    const ear = {
      point: joint(skull, sign * (spiny ? 53 : 48), spiny ? -30 : -45, sign * 23 + 19 * p[`ParamEar${s}`] + 14 * p.ParamSpring, spiny ? .86 : 1)
    };

    out[`Base_Ear${s}`] = ear;
    out[`Ear${s}`] = ear;
  }

  const face = joint(skull, 13 * p.ParamAngleX, spiny ? 4 : 0);

  for (const pattern of [
    "Patch",
    "Spots",
    "Stripes"
  ]) {
    out[`Ink_${pattern}`] = {
      point: joint(face, 4 * p.ParamSeed, 0, p.ParamSeed * 9),
      alpha: p[`Param${pattern}`]
    };
  }

  out.Cheeks = {
    point: face,
    alpha: .52 + .46 * p.ParamBlush
  };
  eyes(out, p, joint(face, 0, spiny ? 0 : -5, 0, spiny ? .89 : .72), spiny ? 39 : 55);
  const nose = joint(face, 5 * p.ParamAngleX, 15 + (p.ParamSniff ?? 0) + (spiny ? 0 : 5));

  const muzzle = {
    point: nose
  };

  out[spiny ? "Chest_Snout" : "Tip_Snout"] = muzzle;
  out.Muzzle = muzzle;
  out.Nose_Button = muzzle;
  out.NoseLight = muzzle;
  out.Mouth = {
    point: joint(nose, 0, 14, 0, .55 + .44 * p.ParamMouthOpenY),
    alpha: p.ParamMouthOpenY
  };
  out.Treat = {
    point: joint(nose, 0, 21 + 9 * (p.ParamLower ?? 0), 4 * breath + (pet.motion.feed === "hedgehog" ? 0 : 11 * p.ParamMouthOpenY), 1 - .13 * p.ParamMouthOpenY - .25 * p.ParamRest - .25 * (p.ParamPull ?? 0)),
    alpha: p.ParamFeed
  };

  toy(p, out, skull);

  return out;
}
