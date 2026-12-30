import type {
  Region
} from "sharp";

import isVertical from "./isVertical";

// 检测框向外补齐笔画后，同一行的相邻框可能重叠。合并后再识别，
// 避免把前一个词的末笔当成下一个词的首字。不同方向的文字仍分开处理。
function mergeOverlaps(row: Region[], vertical: boolean): Region[] {
  const merged: Region[] = [];

  for (const box of row) {
    const previous = merged.at(-1);

    if (!previous || isVertical(previous) !== vertical || isVertical(box) !== vertical ||
        box.left >= previous.left + previous.width || box.top >= previous.top + previous.height) {
      merged.push(box);

      continue;
    }

    const left = Math.min(previous.left, box.left);

    const top = Math.min(previous.top, box.top);

    merged[merged.length - 1] = {
      left,
      top,
      width: Math.max(previous.left + previous.width, box.left + box.width) - left,
      height: Math.max(previous.top + previous.height, box.top + box.height) - top
    };
  }

  return merged;
}

/**
 * 按阅读方向分行、排序并合并重叠文字框，整页竖排时从右向左分列。
 * @param boxes 检测得到的文字区域。
 * @returns 按阅读顺序排列的文字行，各框仍使用原图坐标。
 */
export default function lineGroups(boxes: Region[]): Region[][] {
  const rows: Region[][] = [];

  const vertical = boxes.every(isVertical);

  const thickness = vertical ? "width" : "height";

  const position = vertical ? "top" : "left";

  // 整页都是竖框时，逆时针旋转后原图右侧是第一行，行内从原图上方向下读取。
  const center = (box: Region): number => {
    return vertical ? -(box.left + box.width / 2) : box.top + box.height / 2;
  };

  const sortedBoxes = boxes.toSorted((a, b) => {
    return center(a) - center(b);
  });

  for (const box of sortedBoxes) {
    const lastRow = rows.at(-1);

    const first = lastRow?.[0];

    // 以每行的首框为基准，防止相邻文字框的微小偏移不断累积，把下一行误并入当前行。
    if (first && center(box) - center(first) < Math.min(box[thickness], first[thickness]) / 2) {
      lastRow.push(box);
    } else {
      rows.push([
        box
      ]);
    }
  }

  return rows.map(row => {
    const sorted = row.toSorted((a, b) => {
      return a[position] - b[position];
    });

    return mergeOverlaps(sorted, vertical);
  });
}
