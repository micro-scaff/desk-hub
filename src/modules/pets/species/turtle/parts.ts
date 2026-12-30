import type IPart from "../../pixi/rig/IPart";
import joint from "../../pixi/rig/joint";
import face from "./face";

function limb(out: Record<string, IPart>, p: Record<string, number>, id: string): void {
  const near = id[1] === "L";

  const fore = id[0] === "F";

  const run = p.ParamRun;

  const rest = p.ParamRest;

  const step = p[`ParamStep${id}`] ?? 0;

  const lift = p[`ParamLift${id}`] ?? 0;

  const home = fore ? (near ? 134 : 186) : (near ? 48 : 91);

  const stride = fore ? (near ? 148 : 181) : (near ? 55 : 85);

  const anchorX = home + (stride - home) * run + (fore ? 16 : -10) * p.ParamReach;

  const anchorY = (near ? 236 : 229) - lift;

  const retracted = fore ? (near ? 122 : 164) : (near ? 83 : 111);

  const ground = joint(undefined, anchorX + step + (retracted - anchorX) * rest, anchorY - 10 * rest, 0, (near ? 1 : 0.89) * (1 - 0.45 * rest));

  const foot: IPart = {
    alpha: 1 - rest,
    rows: 9,
    columns: 3,
    point(x, y) {
      const upper = Math.max(0, (49 - y) / 49);

      const bend = Math.sin(upper * Math.PI);

      const dx = upper * ((fore ? -14 : 10) - step) + (fore ? -1 : 1) * bend * (3 + 0.26 * lift);

      return ground(x + dx, (y - 57) * 0.68 + lift * upper - 13 * p.ParamReach * upper);
    }
  };

  out[`Paws_Foot${id}`] = foot;
  out[`FootDetails${id}`] = foot;
}

/**
 * 背甲随四肢轻微俯仰，休息时向内收起脚掌与头颈。
 * @param p 当前动作参数和外观。
 * @returns 按原画名称索引的图层。
 */
export default function parts(p: Record<string, number>): Record<string, IPart> {
  const out: Record<string, IPart> = {};

  const rest = p.ParamRest;

  const center = 112 + 10 * rest;

  const y = 163 + p.ParamBob + 12 * rest - 4 * p.ParamReach;

  out.Shadow = {
    point: joint(undefined, 116, 234, 0, 0.98),
    alpha: 0.94
  };
  const tail = joint(undefined, 47 + 32 * rest, 205 + 4 * rest, -9 + 22 * p.ParamTail);

  out.Base_Tail = {
    point: tail
  };
  out.TailLine = out.Base_Tail;
  const shell = joint(undefined, center, y, p.ParamPitch, 1 + 0.06 * p.ParamGrow);

  const dome: IPart = {
    rows: 5,
    columns: 7,
    point(u, v) {
      return shell(u, v * (1 + 0.012 * p.ParamBreath));
    }
  };

  for (const id of [
    "Tip_Dome",
    "Scutes",
    "Belly_Plastron",
    "PlastronLight",
    "Belly_Rim",
    "RimShine"
  ]) {
    out[id] = dome;
  }

  for (const type of [
    "Patch",
    "Spots",
    "Stripes"
  ]) {
    out[`Ink_Dome${type}`] = {
      ...dome,
      alpha: p[`Param${type}`],
      point(u, v) {
        return dome.point(u + p.ParamSeed * 2 * (1 - (u / 90) ** 2), v + p.ParamSeed * 1.8);
      }
    };
  }

  out.Opening = {
    point: joint(undefined, 153, 204),
    alpha: rest
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    limb(out, p, id);
  }

  face(out, p);
  out.Lettuce = {
    rows: 6,
    point(x, v) {
      return [
        176 + x,
        225 + v + Math.min(0, v) * 0.19 * (p.ParamBite ?? 0)
      ];
    },
    alpha: p.ParamFeed
  };
  const ballX = 203 + 25 * p.ParamBallX;

  out.Ball = {
    point: joint(undefined, ballX, 218 - 12 * p.ParamBallY, 82 * p.ParamBallX),
    alpha: p.ParamPlay
  };
  out.BallShadow = {
    point: joint(undefined, ballX, 237),
    alpha: p.ParamPlay * (0.9 - 0.5 * p.ParamBallY)
  };

  return out;
}
