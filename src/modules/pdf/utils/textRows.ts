import type {
  ITextRun
} from "../types";

interface ICell {
  x: number;
  text: string;
}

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

/** 用最完整的行作列锚点。中间某格缺失时留空，避免把右侧内容整体左移。 */
function align(row: ICell[], anchors: ICell[]): string[] {
  const result: string[] = [];

  let index = 0;

  for (const [
    column,
    cell
  ] of row.entries()) {
    while (index + row.length - column < anchors.length &&
        Math.abs(anchors[index + 1].x - cell.x) < Math.abs(anchors[index].x - cell.x)) {
      result.push("");
      index++;
    }

    result.push(cell.text);
    index++;
  }

  return result;
}

/** PDF 不存储表格结构，先把文本片段按基线合并，再按横向空隙划分单元格。 */
export default function textRows(runs: ITextRun[], table: boolean): string[][] {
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

  const lines = rows.map(row => {
    return cells(row);
  });

  let anchors: ICell[] = [];

  for (const line of lines) {
    if (line.length > anchors.length) {
      anchors = line;
    }
  }

  return lines.map(line => {
    return table ? align(line, anchors) : line.map(cell => {
      return cell.text;
    });
  });
}
