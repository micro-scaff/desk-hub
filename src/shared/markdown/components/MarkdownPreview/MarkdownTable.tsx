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
