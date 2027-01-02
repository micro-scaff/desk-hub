/** 肩、膝、腕之间使用连续的混合权重，让褶皱跟随肢体弯曲。 */
import type IPart from "../types/IPart";
import joint from "./joint";

/**
 * 求一条骨链的局部投影。活动根贴住父关节，远端用独立角度保持掌底形状。
 * @param parent 躯干或头部的投影。
 * @param bone 中立位的根和末端。
 * @param drive 物种给出的末端位移、关节转角、中段弯曲、接地角和肩部跟转权重。
 * @param leg 是否需要锁定脚趾。
 * @returns 绑定到原画关节的网格。
 */
export default function segment(parent: IPart["point"], bone: number[], drive: number[] = [], leg = false): IPart["point"] {
  const [
    x0,
    y0,
    x1,
    y1
  ] = bone;

  const [
    dx = 0,
    dy = 0,
    turn = 0,
    bend = 0,
    foot = 0,
    shoulder = 0
  ] = drive;

  const [
    rx,
    ry
  ] = parent(x0, y0);

  const [
    tx,
    ty
  ] = parent(x1, y1);

  const rotate = joint(undefined, rx, ry, turn);

  const [
    ex,
    ey
  ] = rotate(tx - rx, ty - ry);

  const pad = joint(undefined, ex + dx, ey + dy, foot);

  const vx = x1 - x0;

  const vy = y1 - y0;

  const length = Math.max(1, Math.hypot(vx, vy));

  const norm = length * length;

  return (x, y) => {
    const [
      px,
      py
    ] = parent(x, y);

    const t = Math.max(0, Math.min(1, ((x - x0) * vx + (y - y0) * vy) / norm));

    if (!t && !shoulder) {
      return [
        px,
        py
      ];
    }

    const [
      sx,
      sy
    ] = rotate(px - rx, py - ry);

    const mix = t * t * (3 - 2 * t);

    const arc = 4 * bend * t * (1 - t);

    // 由举爪切换到支撑时整条前臂绕肩转，避免大角度扭转折叠上臂。
    const gain = Math.min(1, shoulder + t * 3);

    const u = px + (sx - px) * gain + dx * mix + arc * vy / length;

    const v = py + (sy - py) * gain + dy * mix - arc * vx / length;

    if (!leg || t < .72) {
      return [
        u,
        v
      ];
    }

    const [
      a,
      b
    ] = pad(x - x1, y - y1);

    const w = Math.min(1, (t - .72) / .25);

    return [
      u + (a - u) * w,
      v + (b - v) * w
    ];
  };
}
