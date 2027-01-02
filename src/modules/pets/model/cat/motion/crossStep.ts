/** 在动作交接时校正两掌的相对运动，靠近时绕过对方，远离时交回原步态。 */
import ease from "../../../utils/math/ease";
import stanceOffset from "./stanceOffset";

type TFrame = Record<string, number>;

/**
 * 记录尚未避让时两只脚掌的相对位置，将纵向距离折算为同等的趾垫宽度。
 * @param p 当前骨架。
 * @param pair 前腿或后腿。
 * @returns 两只脚的横向和纵向间距。
 */
function vector(p: TFrame, pair: string): [number, number] {
  const near = `${pair}R`;

  const far = `${pair}L`;

  const base = pair === "F" ? 20 : 24;

  const gap = base + p[`ParamStep${far}`] + stanceOffset(p, far) - p[`ParamStep${near}`] - stanceOffset(p, near);

  return [
    gap,
    1.4 * (3.5 + p[`ParamLift${far}`] - p[`ParamLift${near}`])
  ];
}

/**
 * 每只猫独立记录相遇前的方向，在同一次交叉中沿同侧弧线跨过支撑脚。
 * @returns 当前帧的跨步控制器。
 */
export default function crossStep(): (p: TFrame, from: TFrame) => void {
  let origin: TFrame | undefined;

  const pairs = [
    "F",
    "H"
  ].map(id => {
    return {
      id,
      last: [
        0,
        0
      ],
      nx: 0,
      ny: 0
    };
  });

  /**
   * 在掌垫即将重合时沿相对速度的法线绕开，优先移动抬起的那只脚。
   * @param p 正在混合的姿势。
   * @param from 发起切换的姿势，连点时重新选择跨步方向。
   * @returns {void} 无返回值。
   */
  function lift(p: TFrame, from: TFrame): void {
    for (const pair of pairs) {
      const {
        id
      } = pair;

      const current = vector(p, id);

      const [
        x,
        y
      ] = current;

      const radius = Math.hypot(x, y);

      if (origin !== from) {
        pair.last = vector(from, id);
        pair.nx = 0;
        pair.ny = 0;
      }

      const dx = x - pair.last[0];

      const dy = y - pair.last[1];

      pair.last = current;

      if (radius >= 19 || p.turn || (p.roll > 0 && p.roll < 1) || (id === "F" ? p.paw : p.scratch)) {
        pair.nx = 0;
        pair.ny = 0;

        continue;
      }

      const speed = Math.hypot(dx, dy);

      if (speed > .001) {
        const entering = radius >= 16 || (!pair.nx && !pair.ny);

        const side = entering ? dx * y - dy * x : dx * pair.ny - dy * pair.nx;

        const sign = side < 0 ? -1 : 1;

        pair.nx = -sign * dy / speed;
        pair.ny = sign * dx / speed;
      }

      // 弧线在 19 个模型单位处与原轨迹相切，不改变正常步幅和支撑点。
      const bend = 11 * ease(1 - radius / 16);

      const vx = x + pair.nx * bend;

      const vy = y + pair.ny * bend;

      const width = 15.5 + Math.max(0, radius - 12) ** 2 / 14;

      const scale = width / Math.max(.001, Math.hypot(vx, vy));

      const horizontal = vx * scale - x;

      const vertical = (vy * scale - y) / 1.4;

      const share = .5 + .48 * vy * scale / width;

      p[`ParamStep${id}L`] += share * horizontal;
      p[`ParamStep${id}R`] -= (1 - share) * horizontal;
      p[`ParamLift${id}L`] += Math.max(0, vertical);
      p[`ParamLift${id}R`] += Math.max(0, -vertical);
    }

    origin = from;
  }

  return lift;
}
