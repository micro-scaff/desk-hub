import type {
  ICell,
  ITextLayout
} from "../../types";

/**
 * 用最完整的行作列锚点。中间某格缺失时留空，避免把右侧内容整体左移。
 * @param row 当前行按横向位置排列的单元格。
 * @param anchors 用于确定各列位置的参考行。
 * @returns 补齐缺失列后的文本数组。
 */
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

  /**
   * 按连续空白拆分扫描页识别出的文本行。
   * @param line 单行识别结果。
   * @returns 按阅读顺序排列的单元格文本。
   */
  split(line) {
    return line.split(/\s+/);
  },

  /**
   * 用单元格最多的一行确定列位置，按横坐标对齐其他行。
   * @param lines 按阅读顺序排列的各行单元格及其横坐标。
   * @returns 已为行内缺失单元格补空的二维文本表。
   */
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
