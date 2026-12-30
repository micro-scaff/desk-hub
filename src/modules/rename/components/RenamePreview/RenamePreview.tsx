import type {
  JSX
} from "react";

import {
  ArrowRight,
  CircleAlert,
  FolderPen,
  PencilLine
} from "lucide-react";

import t from "@/i18";

import type {
  IRenameBatch,
  IRenameRow
} from "../../types";
import styles from "./RenamePreview.module.css";

interface IPreviewProps {
  batch?: IRenameBatch;
  rows?: IRenameRow[];
  reviewing?: "apply" | "undo";
}

/**
 * 预览文件更名或撤销结果并展示冲突。
 * @param props 当前批次、预计文件名和确认阶段。
 * @returns 文件名对照列表。
 */
export default function RenamePreview(props: IPreviewProps): JSX.Element {
  const {
    batch, rows, reviewing
  } = props;

  if (!batch) {
    return (
      <div className={styles.empty}>
        <FolderPen
          size={34}
          strokeWidth={1.6}
          aria-hidden />

        <h2>
          {t("rename:selectFilesToPreviewNewNames")}
        </h2>

        <p>
          {t("rename:selectMultipleFilesAtOnceThePreviewUpdates")}
        </p>
      </div>
    );
  }

  return (
    <div
      className={styles.table}
      tabIndex={reviewing ? 0 : undefined}>
      <table aria-label={t("rename:filenameChangePreview")}>
        <thead>
          <tr>
            <th scope="col">
              {t("rename:currentFilename")}
            </th>

            <th scope="col">
              {t((reviewing === "undo") ? "rename:restoredOriginalName" : "rename:newFilename")}
            </th>

            <th scope="col">
              {t("rename:status")}
            </th>
          </tr>
        </thead>

        <tbody>
          {batch.items.map(({
            name, folder
          }, index) => {
            const row = rows?.[index];

            const changed = row && row.next !== name;

            if (reviewing && row && !changed && !row.issue) {
              return null;
            }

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

                      {t((reviewing === "undo") ? "rename:toRestore" : "rename:toRename")}
                    </span>
                  ) : (
                    <span>
                      {row ? t("rename:unchanged") : "—"}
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
