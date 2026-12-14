import type {
  Region
} from "sharp";

/** 按文字框的纵向中心从上到下分行，再对每行按从左到右的阅读顺序排序。 */
export default function lineGroups(boxes: Region[]): Region[][] {
  const rows: Region[][] = [];

  const center = (box: Region): number => {
    return box.top + box.height / 2;
  };

  const sortedBoxes = boxes.toSorted((a, b) => {
    return center(a) - center(b);
  });

  for (const box of sortedBoxes) {
    const lastRow = rows.at(-1);

    const first = lastRow?.[0];

    // 以每行的首框为基准，防止相邻文字框的微小偏移不断累积，把下一行误并入当前行。
    if (first && center(box) - center(first) < Math.min(box.height, first.height) / 2) {
      lastRow.push(box);
    } else {
      rows.push([
        box
      ]);
    }
  }

  return rows.map(row => {
    return row.toSorted((a, b) => {
      return a.left - b.left;
    });
  });
}
