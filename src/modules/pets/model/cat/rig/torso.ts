/** 以骨盆和肩胛为约束求解胸腹、背部、翻身与道具。 */
import type IPart from "../../rig/types/IPart";
import type skeleton from "./skeleton";

/**
 * 脊柱中心线按步态伸缩，身体旋转时替换可见面。
 * @param output 本帧所有的图层。
 * @param rig 当前关节姿态。
 * @returns {void} 无返回值。
 */
export default function torso(output: Record<string, IPart>, rig: ReturnType<typeof skeleton>): void {
  const {
    hip, shoulder, spec, head, world, flip, bank, p, stage
  } = rig;

  const dx = shoulder[0] - hip[0];

  const dy = (shoulder[1] - hip[1]) * (1 - rig.frontView);

  const length = Math.hypot(dx, dy);

  const deep = spec.depth + p.breath * 3 + p.fluff * 3 - p.lie * 9;

  const span = (spec.width - p.sit * 11 - p.spine * 10) * (1 - .34 * rig.frontView);

  // 蜷睡时腹部在地面摊开，腹线随脊柱下移，胸毛在掌背上方收拢。
  const rest = p.resting ?? 0;

  const skin: IPart = {
    columns: 13,
    rows: 8,
    point(u, v) {
      const along = (u - .5) * span;

      const bridge = 4 * u * (1 - u);

      const lumbar = p.spine * (13 - 6 * u) + p.breath + p.balance * (u - .5) * 6;

      const across = (v - .5) * (deep + bridge * p.spine * 3) - lumbar * bridge + bank * 4 + rest * bridge * v * 11;

      return world((hip[0] + shoulder[0]) * .5 + (along * dx - across * dy) / length, (hip[1] + shoulder[1]) * .5 + (along * dy + across * dx) / length);
    }
  };

  output.body = skin;
  output.back = {
    ...skin,
    alpha: bank ** 4 * .88
  };
  output.belly = {
    ...skin,
    alpha: Math.min(1, flip * 1.6)
  };
  output.soft = {
    ...skin,
    alpha: p.pattern === 0 ? Math.max(0, 1 - p.strength / .68) : 1
  };
  output.bodyInk = {
    ...skin,
    alpha: p.pattern === 0 ? p.strength * p.colored : 0
  };

  // 种子只挪动纹样内部，边界和毛尖仍与躯干对齐。
  const pattern: IPart["point"] = (u, v) => {
    const weight = 16 * u * (1 - u) * v * (1 - v);

    const offset = (p.seed - .5) * weight;

    return skin.point(u + offset * .26, v + offset * .13);
  };

  output.spots = {
    ...skin,
    point: pattern,
    alpha: p.pattern === 1 ? p.strength : 0
  };
  output.patch = {
    ...skin,
    point: pattern,
    alpha: p.pattern === 2 ? p.strength : 0
  };
  const top = head[1] + 12;

  const bottom = Math.min(230, Math.max(top + 30, shoulder[1] + spec.ruff * .48 - rest * 16 + p.breath * 2));

  const center = head[0] - (stage === 0 ? 7 : 14) * (1 - rig.frontView);

  output.ruff = {
    columns: 6,
    rows: 7,
    alpha: 1 - flip * .75,
    point(x, y) {
      const centerX = center + (rig.neck[0] + 2 - center) * y;

      const width = spec.ruff * (1 + .14 * p.fluff + .025 * p.breath + .07 * p.swallow);

      return world(centerX + (x - .5) * width + p.yaw * (1 - y) * 4, top + (bottom - top) * y + p.tip * y * y + 3 * p.swallow * y);
    }
  };
  output.shade = {
    alpha: Math.max(0, .66 - p.jump / 75 - .44 * p.drag),
    point(x, y) {
      return [
        20 + x * 211,
        217 + y * 26
      ];
    }
  };
  output.food = {
    alpha: p.food,
    point(x, y) {
      return [
        (stage === 0 ? 152 : 169) + x * 52,
        204 + y * 33
      ];
    }
  };
  output.ball = {
    alpha: p.ball,
    point(x, y) {
      const a = p.ballX / 12;

      const u = 29 * (x - .5);

      const v = 28 * (y - .5);

      return [
        p.ballX + u * Math.cos(a) - v * Math.sin(a),
        p.ballY + u * Math.sin(a) + v * Math.cos(a)
      ];
    }
  };
}
