/** 各类姿态相对于直立位置的掌心偏移，交接动作与骨架求解统一使用此坐标。 */

/**
 * 根据当前坐卧程度计算前后脚掌的横向位移。
 * @param p 正在采样的姿势。
 * @param leg 前后与左右肢编号。
 * @returns 在模型局部空间内的水平偏移。
 */
export default function stanceOffset(p: Record<string, number>, leg: string): number {
  const front = leg[0] === "F";

  const near = leg[1] === "R";

  const lying = front ? (near ? 21 : 19) : (near ? 4 : 9);

  return lying * p.lie + (front ? -1 : 31) * p.sit + (front ? 6 : -6) * p.drag;
}
