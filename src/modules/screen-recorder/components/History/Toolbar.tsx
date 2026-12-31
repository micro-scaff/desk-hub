import {
  Search,
  X
} from "lucide-react";

import {
  Segments
} from "@/shared/components";

import message from "../../utils/message";
import type {
  IHistoryView
} from "../../types";
import styles from "./toolbar.module.css";

interface IProps {
  view: IHistoryView;
  change: (update: Partial<IHistoryView>) => void;
}

/**
 * 用全局分段选择器筛选媒体类型，输入文件名或日期立即查找。
 * @param props 当前列表偏好和更新方法。
 * @param props.view 已选择的类型和搜索词。
 * @param props.change 更新筛选或搜索。
 * @returns 列表工具栏。
 */
export default function Toolbar({
  view, change
}: IProps): React.JSX.Element {
  return (
    <div className={styles.bar}>
      <Segments<IHistoryView["filter"]>
        hideLabel
        className={styles.types}
        label={message("historyType")}
        value={view.filter}
        options={[
          {
            value: "all",
            label: message("historyAll")
          },
          {
            value: "video",
            label: message("historyVideo")
          },
          {
            value: "audio",
            label: message("historyAudio")
          }
        ]}
        onChange={filter => {
          change({
            filter
          });
        }} />

      <div className={styles.search}>
        <Search
          size={16}
          aria-hidden />

        <input
          type="search"
          value={view.query}
          aria-label={message("historySearch")}
          placeholder={message("historySearch")}
          onChange={event => {
            change({
              query: event.target.value
            });
          }} />

        {view.query && (
          <button
            type="button"
            aria-label={message("clear")}
            title={message("clear")}
            onClick={event => {
              event.currentTarget.parentElement?.querySelector("input")?.focus();
              change({
                query: ""
              });
            }}>
            <X
              size={15}
              aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
