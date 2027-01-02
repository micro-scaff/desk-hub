/** 翻身时沿肩、髋外侧收足，限制掌心与支点的最小间距。 */
import type skeleton from "./skeleton";

type TPoint = [number, number];

/**
 * 先把四肢收到腹前，近掌先蹬伸，回身时远掌先落下。
 * @param rig 本帧的身体角度与翻滚权重。
 * @param leg 近远侧前后肢编号。
 * @param root 腿部支点。
 * @param x 从普通姿势进入翻身前的掌心横坐标。
 * @param y 掌心纵坐标。
 * @returns 受支点、地面及肩宽约束的局部掌心。
 */
export default function rollPaw(rig: ReturnType<typeof skeleton>, leg: string, root: TPoint, x: number, y: number): TPoint {
  const {
    flip, stage
  } = rig;

  if (flip < .0001) {
    return [
      x,
      y
    ];
  }

  const front = leg[0] === "F";

  const near = leg[1] === "R";

  const dx = x - root[0];

  const dy = y - root[1];

  // 近掌沿外弧先伸，远掌屈腕跟随。仰卧时两个进度汇合，翻回时自然交换先后。
  const bend = flip * (1 - flip);

  const phase = flip + bend * (near ? .15 : -.12);

  const start = Math.atan2(dx, dy);

  const raised = front ? (near ? -1.94 : -2.4) : (near ? -2.42 : -3.16);

  const angle = start + phase * (raised - start);

  const reach = (near ? 40 : 65) * (stage === 0 ? .88 : 1);

  const length = Math.hypot(dx, dy) * (1 - phase) + reach * phase;

  const radius = Math.min(length, (222 - root[1] - 6 * flip) / Math.max(.1, Math.cos(angle)));

  // 侧身经过同一投影高度时分开掌尖，远掌略高。两端的爪位仍由原姿势决定。
  const spread = (front ? 46 : 32) * bend;

  return [
    root[0] + radius * Math.sin(angle) + (near ? -spread : spread),
    root[1] + radius * Math.cos(angle) - (near ? 0 : 15 * bend)
  ];
}
