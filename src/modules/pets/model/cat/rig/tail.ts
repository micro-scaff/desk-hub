/** 通过多段切线和独立尾尖控制抬尾、落尾与环绕脚边的姿态。 */
import tailPath from "./tailPath";
import type skeleton from "./skeleton";
import type IPart from "../../rig/types/IPart";

/**
 * 让尾巴从骨盆向外依次弯曲，沿毛发生长方向保持纹理连续。
 * @param out 目标网格。
 * @param rig 姿态和关节位置。
 * @returns {void} 无返回值。
 */
export default function tail(out: Record<string, IPart>, rig: ReturnType<typeof skeleton>): void {
  const {
    p, world
  } = rig;

  const {
    nodes, depth, tuck, sweep
  } = tailPath(rig);

  /**
   * 用相邻节点的有限差分构造平滑的三次样条。
   * @param t 尾部的归一化弧长索引。
   * @param axis 需要采样的坐标轴。
   * @returns 样条坐标。
   */
  function curve(t: number, axis: number): number {
    const n = Math.min(5, Math.max(0, Math.floor(t * 6)));

    const u = t * 6 - n;

    const a = nodes[Math.max(0, n - 1)][axis];

    const b = nodes[n][axis];

    const c = nodes[n + 1][axis];

    const d = nodes[Math.min(6, n + 2)][axis];

    return b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  }

  const project: IPart["point"] = (u, v) => {
    const dx = curve(u + .006, 0) - curve(u - .006, 0);

    const dy = curve(u + .006, 1) - curve(u - .006, 1);

    const wrap = 1 + p.sit * (.1 - .21 * u - .86 * Math.max(0, 1 - 4.8 * u) ** 2);

    const root = 1 - tuck * .7 * Math.max(0, 1 - u * 3);

    const tip = 1 - sweep * .8 * Math.max(0, 5 * u - 4) ** 2;

    const width = rig.spec.tailWidth * (p.fluff * .18 + .82) * wrap * root * tip;

    const radius = width * (v - .5) / Math.max(.1, Math.hypot(dx, dy));

    const x = Math.max(8, curve(u, 0) - dy * radius);

    const y = Math.max(2, curve(u, 1) + dx * radius);

    // 转身时先把竖尾绕回髋部后方，避免尾尖在两耳间被透视压成亮线。
    const fold = Math.max(0, rig.hip[1] - y) * rig.frontView * .84;

    return world(x + (128 - x) * rig.frontView ** 2, y + fold - rig.flip * 10);
  };

  // 绕到前掌时改变同一条尾巴的遮挡层，翻身时尾巴留在身后。
  const base = {
    columns: 24,
    rows: 2,
    point: project,
    depth
  };

  out.rearTail = base;
  out.rearRing = {
    ...base,
    alpha: p.colored * p.strength
  };
  out.rearTip = {
    ...base,
    columns: 6
  };
}
