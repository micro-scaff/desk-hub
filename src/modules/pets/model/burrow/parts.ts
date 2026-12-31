import type TPetDefinition from "../../species/TPetDefinition";
import type IPart from "../rig/IPart";
import joint from "../rig/joint";
import eyes from "../eyes";
import legs from "./legs";

/**
 * 计算短足伙伴的躯干、软刺、耳鼻和道具。头部与食物共用口鼻局部坐标。
 * @param p 动作和外观参数。
 * @param pet 造型及动作模板。
 * @returns 按图集部件名索引的变形。
 */
export default function parts(p: Record<string, number>, pet: TPetDefinition<"burrow">): Record<string, IPart> {
  const out: Record<string, IPart> = {};

  const spiny = pet.anatomy === "hedgehog";

  const curl = p.ParamCurl ?? 0;

  const run = p.ParamRun;

  const side = run + p.ParamStretch;

  const bath = p.ParamBath ?? 0;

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

  if (pet.motion.play === "hedgehog") {
    const x = 192 + 36 * p.ParamBallX;

    out.Chestnut = {
      point: joint(undefined, x, 218 - 8 * p.ParamBallY, 145 * p.ParamBallX),
      alpha: p.ParamPlay
    };
    out.BallShadow = {
      point: joint(undefined, x, 238, 0, 1 - .3 * p.ParamBallY),
      alpha: p.ParamPlay
    };
  } else {
    out.Tub = {
      point: joint(undefined, 128, 197),
      alpha: bath
    };
    out.Foam = {
      point: joint(undefined, 128 + 3 * breath, 196 + 2 * breath),
      alpha: bath
    };
    out.Yuzu = {
      point: joint(skull, -6 + 7 * breath, -80, -14 * breath),
      alpha: bath
    };

    for (const s of [
      "L",
      "R"
    ]) {
      const t = ((p.ParamSteam ?? 0) * .64 + (s === "L" ? 0 : .5)) % 1;

      out[`Steam${s}`] = {
        point: joint(undefined, s === "L" ? 38 : 217, 179 - 34 * t, 9 * breath),
        alpha: bath * Math.sin(t * Math.PI) * .85
      };
    }
  }

  return out;
}
