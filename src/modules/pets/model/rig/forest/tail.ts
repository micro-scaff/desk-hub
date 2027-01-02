/** 同类身体结构的局部关节和贴图投影，接受独立物种的骨架参数。 */
import type IPart from "../types/IPart";
import type TPetDefinition from "../../../species/TPetDefinition";

/**
 * 让尾根、尾腹、尾尖沿三次曲线铺开，按切线法向保持横截面宽度。
 * @param pet 尾毛类型、长度与蓬松度。
 * @param out 已装配的部件。
 * @param p 当前动作、耳尾滞后和外观参数。
 * @param root 运动原点。
 * @returns {void} 无返回值。
 */
export default function tail(pet: TPetDefinition<"ferret" | "fox" | "red-panda">, out: Record<string, IPart>, p: Record<string, number>, root: IPart["point"]): void {
  const {
    ParamRun: run, ParamRest: rest, ParamStretch: stretch, ParamTail: wag, ParamTailTip: tip
  } = p;

  const active = run + stretch;

  const fox = pet.anatomy === "fox";

  const ferret = pet.anatomy === "ferret";

  const height = 228 - pet.shape.legLength + (ferret ? 2 : 6);

  const base = 1 - active;

  const swing = tip + 0.45 * p.ParamTailLag;

  const width = (pet.shape.tailVolume + .11 * p.ParamFluff + .03 * p.ParamGrow) * (1 - .35 * stretch - (fox ? .09 : .04) * run);

  const startX = base * 115 + active * 84;

  const startY = base * 199 + run * height + stretch * 155 + p.ParamBob;

  const endX = base * (ferret ? 25 : 48) + run * (ferret ? 26 : 42) - (p.ParamShift ?? 0) * 2 + stretch * 56 + 6 * swing;

  const endY = base * (ferret ? 124 : 81) + run * (height - pet.shape.tailLength) + stretch * (ferret ? 91 : 58) + 14 * wag + 7 * swing;

  // 靠近身体的尾段收细，卷到面前后仅用末端起伏表现呼吸。
  function mesh(front: boolean): IPart {
    const x0 = front ? 50 : startX;

    const x1 = front ? 85 : base * 42 + active * 46;

    const x2 = front ? 158 : base * (ferret ? 17 : 34) + run * (ferret ? 15 : 31) + stretch * 23 + 4 * wag;

    const x3 = front ? 213 : endX;

    const y0 = front ? 178 : startY;

    const y1 = front ? 225 : base * 210 + run * (ferret ? 175 : 151) + stretch * 162;

    const y2 = front ? 232 : base * 159 + run * (ferret ? 136 : 101) + stretch * 113 + 8 * wag;

    const y3 = front ? (fox ? 182 : 202) + 5 * tip : endY;

    const radius = front ? (fox ? .74 : .85) : width;

    return {
      rows: 20,
      columns: 4,
      alpha: front ? rest : 1 - rest,
      point(x, y) {
        const t = y / 136;

        const s = 1 - t;

        const mid = 3 * t * s;

        const dx = s * s * (x1 - x0) + 2 * s * t * (x2 - x1) + t * t * (x3 - x2);

        const dy = s * s * (y1 - y0) + 2 * s * t * (y2 - y1) + t * t * (y3 - y2);

        const n = x * radius / Math.max(1, Math.hypot(dx, dy));

        return root(s ** 3 * x0 + mid * (s * x1 + t * x2) + t ** 3 * x3 - dy * n, s ** 3 * y0 + mid * (s * y1 + t * y2) + t ** 3 * y3 + dx * n);
      }
    };
  }

  for (const id of [
    "Tail",
    "Wrap"
  ]) {
    const shape = mesh(id === "Wrap");

    out[`Base_${id}`] = shape;
    out[`Tip_${id}`] = shape;
    out[`Shine${id}`] = shape;
  }
}
