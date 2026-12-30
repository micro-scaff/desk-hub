import type IPart from "../rig/IPart";
import joint from "../rig/joint";
import face from "./face";

function wing(out: Record<string, IPart>, p: Record<string, number>, side: string): void {
  const s = side === "L" ? -1 : 1;

  const flight = p.ParamRun;

  const stretch = p.ParamStretch;

  const reach = side === "R" ? p.ParamReach : 0;

  const tuck = side === "R" ? p.ParamPlay - reach : 0;

  // 收拢初级飞羽绕过铃身，仅在敲击时展开翼尖。
  const x = 130 + s * 47 + flight * (-5 - s * 25) - reach * 7 - tuck * (15 + 57 * reach);

  const y = 147 + p.ParamJump + flight * 30 + reach * 7;

  // 起落时先屈腕再展开飞羽，翼根移动途中收紧翼展。
  const span = 1 - 0.4 * reach - 0.3 * stretch - 0.04 * flight - 0.18 * flight * (1 - flight);

  const angle = (p.ParamWing ?? 0) - s * 7 * stretch + 41 * reach - 17 * tuck;

  const pivot = joint(undefined, x, y, -s * angle, span);

  const layer: IPart = {
    columns: 5,
    rows: 10,
    alpha: side === "R" ? 1 - flight : (side === "Far" ? flight : 1),
    point(u, v) {
      const t = Math.max(0, v / 88);

      const flex = (p.ParamFan ?? 0) * t * t;

      return pivot(s * (u - 8 + t * 2 + 6 * flex), v * (0.89 + 0.05 * p.ParamGrow) + 2 * flex);
    }
  };

  for (const id of [
    "Base_Wing",
    "Ink_Feathers",
    "Tip_Primary",
    "Base_Cover",
    "Feathers"
  ]) {
    out[id + side] = layer;
  }
}

/**
 * 按拍翼方向弯曲羽梢，收脚飞行时减弱地面阴影。
 * @param p 本帧的外观和动作参数。
 * @returns 图集各图层对应的网格投影。
 */
export default function parts(p: Record<string, number>): Record<string, IPart> {
  const out: Record<string, IPart> = {};

  const run = p.ParamRun;

  const rest = p.ParamRest;

  const jump = p.ParamJump;

  const grow = p.ParamGrow;

  out.Shadow = {
    point: joint(undefined, 128, 237, 0, 0.92 + 0.04 * grow - 0.27 * run),
    alpha: 0.93 - 0.62 * run
  };
  const rump = joint(undefined, 130 - 15 * run, 173 + jump + 5 * run + 4 * rest, p.ParamPitch, 1 + 0.057 * grow - 0.09 * run);

  const body: IPart = {
    point(x, y) {
      return rump(x * (1 + 0.018 * p.ParamBreath + 0.08 * rest), y * (1 + 0.01 * p.ParamBreath - 0.08 * rest - 0.25 * run));
    }
  };

  out.Base_Body = body;
  out.Belly_Tummy = body;
  out.Chest_Collar = body;
  out.BodyShine = body;
  const tail = joint(undefined, 108 - 8 * run, 192 + jump - 14 * run, -7 + 18 * run + 9 * p.ParamTail, 0.97 - 0.08 * run);

  out.Tip_Tail = {
    columns: 8,
    rows: 3,
    point(x, y) {
      return tail(x, y + (x / 90) ** 2 * 9 * p.ParamTailLag);
    }
  };
  out.TailLines = out.Tip_Tail;

  for (const side of [
    "L",
    "R"
  ]) {
    const s = side === "L" ? -1 : 1;

    const tuck = side === "R" ? rest : 0;

    const toe = joint(undefined, 130 + s * (26 - 7 * run) - 18 * run, 227 + jump - (24 - 2 * s) * run - 32 * tuck, 27 * run + s * 4, 1 - 0.32 * run);

    out[`Paws_Toes${side}`] = {
      alpha: 1 - run * run,
      point: toe
    };
    out[`Claws${side}`] = out[`Paws_Toes${side}`];
    wing(out, p, side);
  }

  wing(out, p, "Far");
  face(out, p);
  out.Seeds = {
    point: joint(undefined, 132, 212),
    alpha: p.ParamFeed
  };
  const ring = p.ParamChime ?? 0;

  const bell = joint(undefined, 207 + 6 * ring, 210 - 9 * Math.abs(ring), 10 + 27 * ring);

  out.BellShadow = {
    point: joint(undefined, 204 + 2 * ring, 238),
    alpha: p.ParamPlay * (0.92 - 0.5 * Math.abs(ring))
  };
  out.Bell = {
    point: bell,
    alpha: p.ParamPlay
  };
  out.Chime = {
    point: bell,
    alpha: p.ParamPlay * Math.min(1, Math.abs(ring) * 2)
  };

  return out;
}
