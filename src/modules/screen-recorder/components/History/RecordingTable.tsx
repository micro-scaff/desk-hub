import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  PencilLine,
  Trash2
} from "lucide-react";

import type {
  IRecording,
  IHistoryView
} from "../../types";
import time from "../../utils/time";
import message from "../../utils/message";
import formatSize from "../../utils/history/formatSize";
import Thumbnail from "./Thumbnail";
import styles from "./table.module.css";

interface IProps {
  items: IRecording[];
  view: IHistoryView;
  change: (value: Partial<IHistoryView>) => void;
  edit: (item: IRecording) => void;
  show: (item: IRecording, deleting: boolean) => void;
}

const columns = {
  created: "historyName",
  duration: "historyDuration",
  size: "historySize"
};

/**
 * 对齐预览、录制时间、时长、容量与独立的编辑和删除操作。
 * @param props 可见录制、当前排序和行操作。
 * @returns 支持键盘排序的历史表格。
 */
export default function RecordingTable(props: IProps): React.JSX.Element {
  const {
    items, view, change, edit, show
  } = props;

  return (
    <table
      className={styles.table}
      aria-label={message("history")}>
      <thead>
        <tr>
          {(Object.keys(columns) as IHistoryView["sort"][]).map(key => {
            const current = key === view.sort;

            const direction = view.descending ? "descending" : "ascending";

            const Order = view.descending ? ArrowDown : ArrowUp;

            return (
              <th
                scope="col"
                key={key}
                className={styles[key]}
                aria-sort={current ? direction : undefined}>
                <button
                  className={styles.sort}
                  title={key === "created" ? message("historyDate") : undefined}
                  type="button"
                  onClick={() => {
                    change({
                      sort: key,
                      descending: !current || !view.descending
                    });
                  }}>
                  {message(columns[key])}

                  {current ? (
                    <Order
                      size={14}
                      aria-hidden />
                  ) : (
                    <ArrowUpDown
                      size={13}
                      aria-hidden />
                  )}
                </button>
              </th>
            );
          })}

          <th
            scope="col"
            className={styles.tools}>
            {message("historyActions")}
          </th>
        </tr>
      </thead>

      <tbody>
        {items.map(item => {
          const preview = `${message("historyPreview")} ${item.name}`;

          const remove = `${message("delete")} ${item.name}`;

          return (
            <tr key={item.id}>
              <td>
                <button
                  type="button"
                  className={styles.file}
                  title={preview}
                  aria-label={preview}
                  onClick={() => {
                    show(item, false);
                  }}>
                  <span className={styles.thumb}>
                    <Thumbnail item={item} />
                  </span>

                  <span className={styles.details}>
                    <strong>
                      {item.name}
                    </strong>

                    <span>
                      {message(item.audioOnly ? "historyAudio" : "historyVideo")}

                      {item.recovered && (
                        <small>
                          {message("recovered")}
                        </small>
                      )}
                    </span>
                  </span>
                </button>
              </td>

              <td>
                {time(item.duration)}
              </td>

              <td>
                {formatSize(item.size)}
              </td>

              <td>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.edit}
                    data-edit={item.id}
                    aria-label={`${message("open")} ${item.name}`}
                    onClick={() => {
                      edit(item);
                    }}>
                    <PencilLine
                      size={15}
                      aria-hidden />

                    {message("open")}
                  </button>

                  <button
                    type="button"
                    className={styles.remove}
                    aria-label={remove}
                    title={remove}
                    onClick={() => {
                      show(item, true);
                    }}>
                    <Trash2
                      size={16}
                      aria-hidden />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
