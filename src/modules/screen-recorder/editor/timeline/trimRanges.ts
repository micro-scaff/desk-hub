import type {
  IDraft
} from "../../types";

type TRanges = IDraft["ranges"];

/**
 * 从现有保留片段中减去任意顺序、允许重叠的删除区间，不改变原片坐标。
 * @param source 已按时间排列的保留区间。
 * @param remove 要移除的手工选区或静音区间。
 * @returns 保留的非空片段；调用方在全部删除时拒绝提交。
 */
export default function trimRanges(source: TRanges, remove: TRanges): TRanges {
  const cuts = remove.filter(part => {
    return part.end > part.start && Number.isFinite(part.end) && Number.isFinite(part.start);
  }).toSorted((a, b) => {
    return a.start - b.start;
  });

  const result: TRanges = [];

  let index = 0;

  for (const part of source) {
    let cursor = part.start;

    while (cursor < part.end && index < cuts.length && cuts[index].start < part.end) {
      const cut = cuts[index];

      if (cut.start > cursor) {
        result.push({
          start: cursor,
          end: cut.start
        });
      }

      cursor = Math.max(cursor, cut.end);

      if (cursor < part.end) {
        index++;
      }
    }

    if (cursor < part.end) {
      result.push({
        start: cursor,
        end: part.end
      });
    }
  }

  return result;
}
