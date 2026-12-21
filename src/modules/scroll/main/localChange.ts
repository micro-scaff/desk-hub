/** 只允许光标、插入符一类局部变化。整行差异或分散在不同段落的差异不能忽略。 */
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
