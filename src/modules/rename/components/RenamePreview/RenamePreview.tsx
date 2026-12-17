import type {
  JSX
} from "react";

import {
  ArrowRight,
  CircleAlert,
  FolderPen,
  PencilLine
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
        <FolderPen
          size={34}
          strokeWidth={1.6}
          aria-hidden />

        <h2>选择文件后预览新名称</h2>
        <p>可一次选择多个文件。调整命名规则时，预览会自动更新。</p>
      </div>
    );
  }

  return (
    <div className={styles.table}>
      <table aria-label="文件名变更预览">
        <thead>
          <tr>
            <th scope="col">原文件名</th>
            <th scope="col">新文件名</th>
            <th scope="col">状态</th>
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
                  <bdi>
                    {name}
                  </bdi>

                  <small>
                    {folder}
                  </small>
                </td>

                <td className={changed ? styles.changed : undefined}>
                  <div className={styles.next}>
                    <ArrowRight
                      size={15}
                      aria-hidden />

                    <bdi>
                      {row?.next ?? "…"}
                    </bdi>
                  </div>
                </td>

                <td>
                  {row?.issue ? (
                    <span className={styles.error}>
                      <CircleAlert
                        size={14}
                        aria-hidden />

                      {row.issue}
                    </span>
                  ) : (changed ? (
                    <span className={styles.pending}>
                      <PencilLine
                        size={14}
                        aria-hidden />
                      待修改
                    </span>
                  ) : (
                    <span>
                      {row ? "不变" : "—"}
                    </span>
                  ))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
