import type {
  ReactNode
} from "react";

import type {
  Token,
  Tokens
} from "marked";

import styles from "./MarkdownPreview.module.css";

interface IProps {
  table: Tokens.Table;
  render: (tokens: Token[]) => ReactNode;
}

/**
 * 按 Markdown 中的表头和列对齐方式渲染表格。
 * @param props 表格数据与单元格渲染方法。
 * @param props.table 词法分析得到的表格节点。
 * @param props.render 将单元格内的词法节点转换为预览内容。
 * @returns 保留列对齐方式的表格。
 */
export default function MarkdownTable({
  table, render
}: IProps): React.JSX.Element {
  function cells(row: Tokens.TableCell[], line: number): ReactNode {
    const items = [];

    for (const [
      column,
      cell
    ] of row.entries()) {
      const Cell = cell.header ? "th" : "td";

      items.push(<Cell
        key={column}
        style={{
          textAlign: cell.align ?? undefined
        }}>
        {render(cell.tokens)}
      </Cell>);
    }

    return (
      <tr key={line}>
        {items}
      </tr>
    );
  }

  return (
    <div className={styles.table}>
      <table>
        <thead>
          {cells(table.header, 0)}
        </thead>

        <tbody>
          {table.rows.map((row, index) => {
            return cells(row, index);
          })}
        </tbody>
      </table>
    </div>
  );
}
