/** 将坐标限制在指定范围内，边界值也可取到。 */
export default function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
