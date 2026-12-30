import type {
  ICell,
  ITextRun
} from "../types";

function cells(row: ITextRun[]): ICell[] {
  const result: ICell[] = [];

  let edge = -Infinity;

  const sorted = row.toSorted((a, b) => {
    return a.x - b.x;
  });

  for (const run of sorted) {
    const previous = result.at(-1);

    const gap = run.x - edge;

    const em = Math.max(run.height, 1);

    if (!previous || gap > em * 0.85) {
      result.push({
        x: run.x,
        text: run.text
      });
    } else {
      previous.text += (gap > em * 0.16 ? " " : "") + run.text;
    }

    edge = Math.max(edge, run.x + run.width);
  }

  return result;
}

/**
 * 先把文本片段按基线合并，再按横向空隙划分单元格。
 * @param runs 页面上的文字片段。
 * @returns 按阅读顺序组织的文本行。
 */
export default function textRows(runs: ITextRun[]): ICell[][] {
  const rows: ITextRun[][] = [];

  const sorted = runs.toSorted((a, b) => {
    return a.y - b.y;
  });

  for (const run of sorted) {
    const row = rows.at(-1);

    const first = row?.[0];

    if (first && Math.abs(first.y - run.y) < Math.max(2, Math.min(first.height, run.height) * 0.45)) {
      row.push(run);
    } else {
      rows.push([
        run
      ]);
    }
  }

  return rows.map(row => {
    return cells(row);
  });
}
