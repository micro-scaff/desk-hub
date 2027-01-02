/** 同类身体结构的局部关节和贴图投影，接受独立物种的骨架参数。 */
import type TPetDefinition from "../../../species/TPetDefinition";
import type IPart from "../types/IPart";
import joint from "../joints/joint";
import head from "./head";
import leg from "./leg";
import type IToy from "./IToy";

type TAnchor = ReturnType<typeof leg>;

/**
 * 以肩腕、髋踝四点插值飞膜，边缘随气流略为弯曲。
 * @param front 前肢锚点。
 * @param rear 后肢锚点。
 * @param root 角色根关节。
 * @param spread 手脚展开程度。
 * @returns 含飞膜透明度的网格。
 */
function membrane(front: TAnchor, rear: TAnchor, root: IPart["point"], spread: number): IPart {
  return {
    columns: 8,
    rows: 9,
    alpha: Math.max(0, Math.min(1, (spread - .7) * 3.85)),
    point(x, y) {
      const u = x / 96;

      const v = (y - 3) / 94;

      const a = (1 - u) * (1 - v);

      const b = u * (1 - v);

      const c = (1 - u) * v;

      const d = u * v;

      const bow = Math.sin(v * Math.PI) * Math.sin(u * Math.PI);

      return root(
          a * front[0][0] + b * front[1][0] + c * rear[0][0] + d * rear[1][0] - 3 * bow,
          a * front[0][1] + b * front[1][1] + c * rear[0][1] + d * rear[1][1] + 4 * bow
      );
    }
  };
}

/**
 * 由树栖小宠的动作与配色生成完整网格，尾巴从骨盆向尾尖依次传递回弹。
 * @param p 本帧的姿态、成长和外观参数。
 * @param pet 物种定义。
 * @param toy 本物种的玩具投影和抓握约束。
 * @returns 按图层名称索引的关节投影。
 */
export default function parts(p: Record<string, number>, pet: TPetDefinition<"squirrel" | "sugar-glider">, toy: IToy): Record<string, IPart> {
  const glider = pet.anatomy === "sugar-glider";

  const result: Record<string, IPart> = {};

  const {
    ParamRun: run, ParamStretch: stretch, ParamRest: rest, ParamPlay: play, ParamBreath: breath, ParamGrow: grow
  } = p;

  const active = run + stretch;

  const glide = p.ParamGlide ?? 0;

  const center = glider ? 136 : 146;

  const sit = 1 - active - rest - play;

  const x = center * sit + 115 * active + 118 * rest + toy.bodyX * play;

  const y = 183 - 8 * active - 5 * (run - glide) + 18 * rest + p.ParamBob;

  const root = joint(undefined, 0, p.ParamJump);

  const spine = joint(root, x, y, p.ParamPitch);

  const body: IPart = {
    columns: 8,
    rows: 7,
    point(u, v) {
      const arch = Math.max(0, 1 - (u / 44) ** 2) * Math.max(0, v) * .13 * active;

      return spine(
          u * (.92 + .06 * grow + .012 * breath + .26 * active + .21 * rest - .22 * glide),
          v * (1 - .21 * stretch - .04 * run - .3 * rest + .015 * breath) - arch - grow * 2
      );
    }
  };

  result.Base_Body = body;
  result.Belly_Body = body;
  result.BodyLight = body;

  for (const style of [
    "Stripes",
    "Spots",
    "Patch"
  ]) {
    result[`Ink_Back${style}`] = {
      ...body,
      alpha: p[`Param${style}`],
      point(u, v) {
        return body.point(u + 5 * p.ParamSeed * (1 - (u / 55) ** 2), v);
      }
    };
  }

  result.Chest_Bib = {
    point: joint(spine, 31 * active - 24 * glide, 3 * breath, 0, .93 + .1 * p.ParamFluff - .19 * active)
  };
  result.Ruff = result.Chest_Bib;
  const plume: IPart = {
    columns: 9,
    rows: 16,
    point(u, v) {
      const high = Math.max(0, -v / (glider ? 89 : 161));

      const sway = p.ParamTail + .73 * p.ParamTailLag;

      const tip = Math.max(0, 1 + u / 125) * high * high;

      const ripple = high * 4 * sway + (high * high * 4 + tip * 13) * p.ParamTailTip;

      const width = .97 - .246 * stretch - .15 * run - .186 * rest - .095 * play + .03 * p.ParamFluff;

      const height = 1 - .274 * stretch - .12 * run - .38 * rest - .085 * play - .1 * (1 - p.ParamFluff);

      return root(x + 11 * run + u * width + ripple, 201 - 22 * stretch - 14 * run + 9 * glide + v * height + Math.min(0, p.ParamBob) - (4 * high + 10 * tip) * sway + 2 * breath);
    }
  };

  result.Base_Tail = plume;
  result.Tip_Cap = plume;
  result.TailLight = plume;
  result.Shadow = {
    point(u, v) {
      return [
        x + (u - 128) * (.82 + .11 * active + .088 * rest + .004 * p.ParamJump),
        v
      ];
    },
    alpha: .88 + .013 * p.ParamJump
  };
  const muzzle = head(pet, p, result, root, toy);

  for (const side of [
    "L",
    "R"
  ]) {
    const fore = leg(pet, `F${side}`, p, result, root, muzzle, toy);

    const hind = leg(pet, `H${side}`, p, result, root, muzzle, toy);

    if (glider) {
      const web = membrane(fore, hind, root, glide);

      result[`Belly_Web${side}`] = web;
      result[`WebLight${side}`] = web;
    }
  }

  toy.project(p, result);

  return result;
}
