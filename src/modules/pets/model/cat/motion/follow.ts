/** 让眼球先找目标，再由脖颈追随，耳尖和尾梢在反向时有短暂滞后。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import type TCatAction from "../TCatAction";

/**
 * 采用临界阻尼的闭式解，避免低帧率下抖动或过冲。
 * @param rate 角频率，单位为弧度每秒。
 * @returns 接收目标值、帧间秒数和重置标记的独立跟随器。
 */
function spring(rate: number): (target: number, dt: number, reset: boolean) => number {
  let x = 0;

  let v = 0;

  return (target, dt, reset) => {
    if (reset) {
      x = target;
      v = 0;
    }

    const gap = x - target;

    const delta = (v + gap * rate) * dt;

    const decay = Math.exp(-rate * dt);

    x = target + (gap + delta) * decay;
    v = (v - rate * delta) * decay;

    return x;
  };
}

/**
 * 给一只猫创建独立的视线、颈部和末梢惯性状态。
 * @returns 就地更新本帧骨骼的方法。
 */
export default function follow() {
  const eyes = spring(34);

  const neck = spring(13);

  const eyeX = spring(34);

  const eyeY = spring(34);

  const turn = spring(13);

  const nod = spring(13);

  const ear = spring(17);

  const tail = spring(10);

  /**
   * 把屏幕方向变换到本地骨架，分别求解每节跟随量。
   * @param p 当前动作的关节值。
   * @param input 指针及朝向。
   * @param action 当前动作。
   * @param dt 实际帧间秒数。
   * @param reset 是否立即采用目标值。
   * @returns {void} 无返回值。
   */
  return function update(p: Record<string, number>, input: IAvatarProps, action: TCatAction, dt: number, reset: boolean): void {
    const gaze = !input.reduced && (action === "idle" || action === "look") ? input.gaze : undefined;

    const weight = gaze?.weight ?? 0;

    const dx = (gaze?.x ?? 0) * (input.facing === "left" ? -weight : weight);

    const dy = (gaze?.y ?? 0) * weight;

    // 不只平滑目标坐标，失去目标时也逐渐交回自主视线。
    const aimed = eyes(weight, dt, reset);

    const turned = neck(weight, dt, reset);

    const x = turn(dx, dt, reset);

    const y = nod(dy, dt, reset);

    // 同步淡出自主转头的倾斜和颈部位移，防止指针与自主探看的偏移相加。
    const glance = (action === "idle" || action === "look") ? p.yaw * (1 - turned) : 0;

    p.gazeX = p.gazeX * (1 - aimed) + eyeX(dx, dt, reset);
    p.gazeY = p.gazeY * (1 - aimed) + eyeY(dy, dt, reset);
    p.yaw = p.yaw * (1 - turned) + x * .92;
    p.pitch = p.pitch * (1 - turned) + y * .8;
    p.tilt += x * 7 + 9.7 * glance;
    p.headX += x * 4 + 3.5 * glance;
    p.headY += y * 5 - 1.5 * glance;

    const pitch = p.tilt / 15 + p.headY / 33;

    const lag = ear(pitch, dt, reset) - pitch;

    p.earL += .54 * lag;
    p.earR -= .43 * lag;
    p.tip += .62 * (tail(p.tail, dt, reset) - p.tail);
  };
}
