/**
 * 截断超出动作时段的进度，让开始与结束的速度都回到零。
 * @param value 归一化的时段进度。
 * @returns 介于零和一之间的缓动权重。
 */
export default function ease(value: number): number {
  const x = Math.max(0, Math.min(1, value));

  return x * x * (3 - 2 * x);
}
