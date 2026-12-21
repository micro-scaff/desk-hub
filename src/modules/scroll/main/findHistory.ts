import localChange from "./localChange";

/** 返回当前可见内容距离已拼接末尾的行数。片段只定位候选，必须复核整个可见区域。 */
export default function findHistory(history: Buffer, visible: Buffer, columns: number): number | undefined {
  const end = history.length - visible.length;

  const exact = history.lastIndexOf(visible);

  if (exact !== -1 && exact % columns === 0) {
    return (end - exact) / columns;
  }

  // 回滚后局部闪动会破坏整帧的精确匹配。用首尾两个不相邻的片段独立定位，
  // 遇到空白或重复表格时限制候选数，避免在主进程中反复比对整张长图。
  const length = Math.floor(visible.length / columns / 3) * columns;

  function search(start: number): number | undefined {
    const anchor = visible.subarray(start, start + length);

    let limit = end;

    for (let attempt = 0; attempt < 4 && limit >= 0; attempt++) {
      const pos = history.lastIndexOf(anchor, start + limit) - start;

      if (pos < 0) {
        return;
      }

      if (pos % columns === 0 && localChange(history.subarray(pos, pos + visible.length), visible, columns)) {
        return (end - pos) / columns;
      }

      limit = pos - 1;
    }
  }

  return search(0) ?? search(visible.length - length);
}
