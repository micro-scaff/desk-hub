/** 小蛇盘身、吐信和风车的关节投影。 */
import lift from "../../rig/joints/lift";
import type IPart from "../../rig/types/IPart";
import joint from "../../rig/joints/joint";
import eyes from "../../rig/joints/eyes";
import body from "./body";

/**
 * 独立控制眼睑和蛇信，头部带动口鼻、食物和颈部，风车只绕固定的轴心转动。
 * @param p 当前物种动作、成长和花纹参数。
 * @returns 对应所有图集部件的关节网格。
 */
export default function parts(p: Record<string, number>): Record<string, IPart> {
  const out: Record<string, IPart> = {};

  const skull = joint(undefined, 132 + p.ParamHeadX, 98 + p.ParamHeadY, p.ParamAngleZ, p.ParamHeadScale);

  body(out, p, skull);
  const run = p.ParamRun;

  const face = joint(skull, 12 * p.ParamAngleX + 14 * run, 2 - 4 * run);

  out.Base_Head = {
    point: skull
  };
  out.Belly_Chin = out.Base_Head;
  out.HeadLight = out.Base_Head;
  out.Brows = {
    point: (x, y) => {
      return skull(22 * run + x * (1 - .35 * run), y - 5 * run);
    }
  };
  out.Sheen = {
    point: skull,
    alpha: p.ParamFluff
  };

  for (const type of [
    "Spots",
    "Patch",
    "Stripes"
  ]) {
    out[`Ink_${type}`] = {
      point: joint(skull, 5 * p.ParamSeed + 3 * p.ParamAngleX + 7 * run, -3 * run, p.ParamSeed * 6, 1 - .09 * run),
      alpha: p[`Param${type}`]
    };
  }

  out.Cheeks = {
    point: (x, y) => {
      return face(x * (1 - .35 * run), y);
    },
    alpha: .72 + .28 * p.ParamBlush
  };
  eyes(out, p, face, 33 - 6 * run);
  const snout = joint(face, 7 * p.ParamAngleX + 5 * run, 18 + 7 * run);

  out.Snout = {
    point: snout
  };
  const open = p.ParamMouthOpenY;

  out.Mouth = {
    alpha: Math.min(1, 5 * open),
    point: (x, y) => {
      return snout(x, 8 + (y - 8) * open);
    }
  };
  const [
    lipX,
    lipY
  ] = snout(0, 10 + 2 * open);

  const tongue = p.ParamTongue;

  // 离开爬行姿态、头部让开之后再探向风车。
  const reach = p.ParamPlay * Math.max(0, 1 - 4 * run);

  const flick = joint(snout, 0, 10 + 2 * open, -67 * run);

  out.Nose_Tongue = {
    rows: 10,
    alpha: Math.min(1, tongue * 5),
    point(x, y) {
      const t = y / 32;

      const [
        u,
        v
      ] = flick(x + 4 * t ** 2 * p.ParamTail, y * tongue * (.73 + .21 * p.ParamFeed + .35 * run));

      return [
        u + reach * (lipX + (191 - lipX) * t * tongue - x * .44 - u),
        v + reach * (lipY + (154 - lipY) * t * tongue + x * .84 + 6 * Math.sin(t * Math.PI) - v)
      ];
    }
  };

  const take = p.ParamEgg ?? 0;

  const shell = p.ParamShell ?? 0;

  out.Treat = {
    point: joint(undefined, 156 + (lipX - 156) * take, 219 + (lipY + 12 * shell - 219) * take, 16 - 35 * take, .83 * shell),
    alpha: p.ParamFeed * Math.min(1, shell * 4)
  };
  out.Stick = {
    point: joint(undefined, 214, 154),
    alpha: reach
  };
  out.Pinwheel = {
    point: joint(undefined, 214, 154, -12 + (p.ParamSpin ?? 0)),
    alpha: reach
  };

  return lift(out, p.ParamJump, [
    "Shadow",
    "Pinwheel",
    "Treat",
    "Stick"
  ]);
}
