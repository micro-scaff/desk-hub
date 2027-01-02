/** 沿脊线装配蛇身并处理盘身时的遮挡。 */
import type IPart from "../../rig/types/IPart";
import joint from "../../rig/joints/joint";
import slither from "../motion/slither";
import tail from "./tail";

/**
 * 用同一条脊线连接尾尖、腹部和颈根，收拢时将后半圈藏在前腹后面。
 * @param out 按图集顺序更新的部件。
 * @param p 姿态和缩放参数。
 * @param skull 头部坐标系。
 * @returns {void} 无返回值。
 */
export default function body(out: Record<string, IPart>, p: Record<string, number>, skull: IPart["point"]): void {
  const run = p.ParamRun;

  const rest = p.ParamRest;

  const size = 1 + .09 * p.ParamGrow;

  const {
    head, point: spine
  } = slither(p);

  out.ChinShadow = {
    point: joint(undefined, 132 + p.ParamHeadX, 98 + p.ParamHeadY + 55 * p.ParamHeadScale, 0, 1 + .38 * run),
    alpha: run * .76
  };

  out.Shadow = {
    columns: 48,
    point(x, y) {
      const u = 121 + 6 * run + x * (.96 + .05 * run);

      const depth = Math.max(0, Math.min(1, (u - 11) / 78));

      const chin = Math.max(0, Math.min(1, 1 + (u - head) / 50));

      const [
        sx,
        sy
      ] = spine(Math.min(head, u), 0);

      const contact = sy + (4 + 17 * depth) * size + (55 * p.ParamHeadScale - 21 * size) * chin;

      return [
        u > head ? u : sx,
        236 + (contact - 236) * run + y * (.96 - .2 * run)
      ];
    }
  };

  const coil: IPart = {
    point: joint(undefined, 128, 186 + 19 * run + 6 * rest, 0, 1 - .36 * run + .014 * p.ParamBreath),
    alpha: Math.max(0, 1 - 1.7 * run)
  };

  out.Base_Coil = coil;
  out.CoilLight = coil;

  const tip = tail(p, spine, size);

  out.Base_Tail = tip;
  out.Tip_Cap = tip;
  out.TailLight = tip;

  const [
    headX,
    headY
  ] = skull(0, 20 * (1 - run));

  const [
    , base
  ] = spine(144, 0);

  const lift = headY - spine(headX, 0)[1];

  const neckPoint = (t: number): [number, number] => {
    const bow = Math.sin(t * Math.PI) * (14 + 6 * p.ParamBreath) * (1 - run) ** 2;

    const upright = headY + (base - headY) * t;

    const [
      u,
      v
    ] = spine(headX + t * (144 - headX) - bow, 0);

    return [
      u,
      upright + (v + lift * (1 - t) - upright) * run
    ];
  };

  const neck: IPart = {
    rows: 24,
    columns: 6,
    point(x, y) {
      const t = y / 112;

      const swallow = p.ParamSwallow ?? 0;

      const bulge = Math.sin(swallow * Math.PI) * Math.exp(-(((t - swallow) / .2) ** 2));

      const width = x * (.96 + .34 * bulge - .33 * run) * size;

      const [
        u,
        v
      ] = neckPoint(t);

      // 起身时颈根随切线旋转，避免横截面在斜向支撑时压成一条线。
      const [
        nextX,
        nextY
      ] = neckPoint(t + .005);

      const angle = Math.atan2(u - nextX, nextY - v) * Math.min(1, run * 1.6);

      return [
        u + width * Math.cos(angle),
        v + width * Math.sin(angle)
      ];
    }
  };

  out.Base_Neck = neck;
  out.Chest_Throat = neck;
  out.NeckLight = neck;
  const tube: IPart = {
    columns: 40,
    rows: 5,
    point(x, y) {
      const u = 37 + .99 * x + run * (4 - .105 * x);

      const taper = Math.max(0, 1 - x / 76);

      return spine(u, y * (.96 - (.12 + .38 * taper ** 2) * run) * size);
    }
  };

  out.Base_Body = tube;
  out.Belly_Body = tube;
  out.Paws_Scutes = tube;

  // 展开时将轮廓移到底层，使腹部与尾根连成一笔。
  out.GlideOutline = {
    ...tube,
    alpha: run
  };
  out.GlideLight = {
    ...tube,
    alpha: run
  };
  out.BodyLight = {
    ...tube,
    alpha: 1 - run
  };

  for (const type of [
    "Stripes",
    "Patch",
    "Spots"
  ]) {
    out[`Ink_Back${type}`] = {
      ...tube,
      alpha: p[`Param${type}`],
      point(x, y) {
        return tube.point(x + 4 * p.ParamSeed, y);
      }
    };
  }
}
