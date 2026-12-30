import type IPart from "../../pixi/rig/IPart";
import joint from "../../pixi/rig/joint";
import type TKind from "./TKind";
import anatomy from "./anatomy";
import head from "./head";
import leg from "./leg";
import tail from "./tail";

/**
 * 按坐姿、侧向运动、伸展和侧卧的混合权重装配小宠的完整骨架。
 * @param kind 小宠物种。
 * @param p 合成后的动作和外观参数。
 * @returns 图集各部件的坐标投影与透明度。
 */
export default function parts(kind: TKind, p: Record<string, number>): Record<string, IPart> {
  const result: Record<string, IPart> = {};

  const root = joint(undefined, 0, p.ParamJump);

  const chin = kind === "chinchilla";

  const pig = kind === "guinea-pig";

  const compact = pig || kind === "hamster";

  const {
    ParamRun: run, ParamStretch: stretch, ParamRest: rest, ParamBreath: breath, ParamGrow: grow
  } = p;

  const active = run + stretch;

  const center = chin ? 138 : 128;

  const height = pig ? 187 : 182;

  // 仓鼠与豚鼠腹部贴近地面，伸展时背部保持低平。
  const back = compact ? (pig ? 4 : 0) * active + 2 * stretch : 11 * active;

  const hip = joint(root, center + (110 - center) * active - 10 * rest, height - back + 17 * rest + p.ParamBob, p.ParamPitch);

  const width = 1 + breath * .022 + grow * .06 + (compact ? .11 : .24) * active + .12 * rest;

  const fur: IPart = {
    rows: 7,
    columns: 7,
    point(x, y) {
      const arch = active * Math.max(0, 1 - (x / 45) ** 2) * Math.max(0, y) * (compact ? .08 : .16);

      return hip(x * width, y * (1 - .32 * rest - .17 * active + .014 * breath) - 2 * grow - arch);
    }
  };

  result.Base_Body = fur;
  result.Belly_Body = fur;
  result.BodyLight = fur;

  for (const style of [
    "Patch",
    "Stripes",
    "Spots"
  ]) {
    result[`Ink_Back${style}`] = {
      ...fur,
      alpha: p[`Param${style}`],
      point(x, y) {
        return fur.point(x + p.ParamSeed * 5 * (1 - (x / 53) ** 2), y);
      }
    };
  }

  result.Chest_Bib = {
    point: joint(hip, 40 * active, 3 * breath, .8 * p.ParamPitch, .9 + .11 * p.ParamFluff - .24 * active)
  };
  result.Ruff = result.Chest_Bib;
  result.Shadow = {
    point: (x, y) => {
      return [
        center + (x - 128) * (.82 + .12 * active + .08 * rest + .004 * p.ParamJump),
        y
      ];
    },
    alpha: .87 + .017 * p.ParamJump
  };
  tail(kind, result, p, root);
  const top = head(kind, result, p, root);

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    leg(kind, id, result, p, root, top);
  }

  const ball = 184 + 43 * p.ParamBallX;

  const rise = anatomy[kind].ball * p.ParamBallY;

  result.Ball = {
    point: joint(undefined, ball, 221 - rise, -190 * p.ParamBallX),
    alpha: p.ParamPlay
  };
  result.BallShadow = {
    point: joint(undefined, ball, 239, 0, 1 - .37 * p.ParamBallY),
    alpha: p.ParamPlay * (.83 - .52 * p.ParamBallY)
  };

  return result;
}
