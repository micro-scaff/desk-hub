/**
 * 将宠物数值限制在指定范围内，边界值也可取到。
 * @param value 待约束的数值。
 * @param min 允许的最小值。
 * @param max 允许的最大值。
 * @returns 限制在闭区间内的数值。
 */
export default function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
