import type {
  JSX
} from "react";

import {
  Files
} from "lucide-react";

import type {
  IRenameBatch,
  IRenameRow
} from "../../types";
import styles from "./RenamePreview.module.css";

interface IPreviewProps {
  batch?: IRenameBatch;
  rows?: IRenameRow[];
}

export default function RenamePreview({
  batch, rows
}: IPreviewProps): JSX.Element {
  if (!batch) {
    return (
      <div className={styles.empty}>
        <Files size={34} />
        <strong>选择文件后在这里预览新名称</strong>
        <p>支持多选，按文件名排序，保留原目录和扩展名</p>
      </div>
    );
  }

  return (
    <div className={styles.table}>
      <table>
        <thead>
          <tr>
            <th>原文件名</th>
            <th>新文件名</th>
            <th>状态</th>
          </tr>
        </thead>

        <tbody>
          {batch.items.map(({
            name, folder
          }, index) => {
            const row = rows?.[index];

            const changed = row && row.next !== name;

            return (
              <tr key={`${folder}/${name}`}>
                <td>
                  {name}

                  <small>
                    {folder}
                  </small>
                </td>

                <td className={changed ? styles.changed : undefined}>
                  {row?.next ?? "…"}
                </td>

                <td className={row?.issue ? styles.error : undefined}>
                  {row?.issue ?? (row ? (changed ? "待修改" : "不变") : "—")}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
