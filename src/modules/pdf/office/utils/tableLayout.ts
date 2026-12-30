import type {
  ICell,
  ITextLayout
} from "../../types";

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

/**
 * 按空白或单元格横坐标推断 Excel 表格的列。
 */
const tableLayout: ITextLayout = {

  // 扫描件没有原始坐标，只能用识别结果中的空白分列。
  split(line) {
    return line.split(/\s+/);
  },
  columns(lines) {
    let anchors: ICell[] = [];

    for (const line of lines) {
      if (line.length > anchors.length) {
        anchors = line;
      }
    }

    return lines.map(line => {
      return align(line, anchors);
    });
  }
};

export default tableLayout;
