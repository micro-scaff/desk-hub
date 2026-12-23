/**
 * 计算图片下一个方向，复位时清除手动旋转。
 * @param current 当前顺时针直角数
 * @param step 方向增量，零表示复位
 * @returns 零到三之间的直角数
 */
export default function nextTurns(current: number | undefined, step: number): number {
  return step ? ((current ?? 0) + step + 4) % 4 : 0;
}
