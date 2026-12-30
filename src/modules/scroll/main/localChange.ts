/**
 * 判断两个灰度区域的变化是否局限在光标或插入符大小的范围内。
 * @param first 基准区域的灰度样本。
 * @param next 待比较区域的灰度样本。
 * @param columns 每行采样的列数。
 * @returns 没有变化或变化足够集中时返回 true。
 */
export default function localChange(first: Uint8Array, next: Uint8Array, columns: number): boolean {
  let top = next.length;

  let left = columns;

  let right = 0;

  const maxRows = Math.ceil(next.length / columns / 8);

  for (const [
    i,
    element
  ] of next.entries()) {
    if (first[i] === element) {
      continue;
    }

    const x = i % columns;

    top = Math.min(top, i - x);
    left = Math.min(left, x);
    right = Math.max(right, x);

    if (i - top >= maxRows * columns || right - left >= columns / 5) {
      return false;
    }
  }

  return true;
}
