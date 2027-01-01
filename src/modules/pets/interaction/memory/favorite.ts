/**
 * 为桌面邀约与收藏盒选择次数最多的已知小游戏或伙伴。
 */

/**
 * 次数相同保留先遇到的一项，避免每次重新渲染时变动。
 * @param counts 可选的互动计数。
 * @returns 最偏爱的项目，无记录时返回空值。
 */
export default function favorite<T extends string>(counts?: Partial<Record<T, number>>): T | undefined {
  if (!counts) {
    return;
  }

  let highest = 0;

  let winner: T | undefined;

  for (const key of Object.keys(counts) as T[]) {
    const total = counts[key] ?? 0;

    if (total > highest) {
      highest = total;
      winner = key;
    }
  }

  return winner;
}
