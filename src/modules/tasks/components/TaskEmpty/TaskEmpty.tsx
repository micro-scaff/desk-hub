import {
  SearchX
} from "lucide-react";

import t from "@/i18";

import taskFilterLabel from "../../utils/taskFilterLabel";
import styles from "./TaskEmpty.module.css";

interface IEmptyProps {
  filter: string;
  searching: boolean;
  otherMatches: number;
  clear: () => void;
}

/**
 * 根据筛选和搜索状态提示列表为空的原因。
 * @param props 当前筛选条件和清除操作。
 * @param props.filter 所选待办状态。
 * @param props.searching 是否输入了搜索词。
 * @param props.otherMatches 其他筛选状态下匹配搜索词的待办数。
 * @param props.clear 清除搜索或切换到全部匹配项。
 * @returns 待办空状态或搜索提示。
 */
export default function TaskEmpty({
  filter, searching, otherMatches, clear
}: IEmptyProps): React.JSX.Element {
  if (searching) {
    return (
      <div className={styles.empty}>
        <SearchX
          size={40}
          strokeWidth={1.5}
          aria-hidden />

        <h2>
          {otherMatches ? t("tasks:noMatchingTasksIn", {
            value1: taskFilterLabel(filter)
          }) : t("tasks:noMatchingTasks")}
        </h2>

        <button
          className="btn"
          onClick={clear}>
          {otherMatches ? t("tasks:viewAllMatches", {
            value1: String(otherMatches)
          }) : t("tasks:clearSearch")}
        </button>
      </div>
    );
  }

  return (
    <div className={styles.empty}>
      <svg
        width="152"
        height="120"
        viewBox="0 0 152 120"
        fill="none"
        aria-hidden>
        <ellipse
          cx="76"
          cy="108"
          rx="48"
          ry="4"
          fill="currentColor"
          opacity=".1" />

        <circle
          cx="76"
          cy="59"
          r="51"
          fill="currentColor"
          opacity=".07" />

        <g
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          opacity=".55">
          <path d="M25 27v10m-5-5h10m94-11v8m-4-4h8M17 70h4m-2-2v4" />

          <circle
            cx="134"
            cy="61"
            r="2.5" />
        </g>

        <g transform="rotate(-10 76 59)">
          <rect
            x="42"
            y="19"
            rx="10"
            width="66"
            height="83"
            fill="var(--accent-soft)" />

          <rect
            x="42"
            y="19"
            rx="10"
            width="66"
            height="83"
            fill="currentColor"
            opacity=".24" />
        </g>

        <g transform="rotate(7 76 59)">
          <rect
            x="45"
            y="19"
            width="65"
            height="83"
            rx="9"
            fill="var(--surface)"
            stroke="currentColor"
            strokeOpacity=".48"
            strokeWidth="2" />

          <rect
            x="62"
            y="13"
            width="31"
            height="12"
            rx="5"
            fill="currentColor" />

          <g
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round">
            <path d="m57 42 3 3 6-7m-9 21 3 3 6-7" />

            <path
              d="M74 42h22M74 59h17M74 76h12"
              opacity=".36" />

            <rect
              x="57"
              y="72"
              width="8"
              height="8"
              rx="2"
              opacity=".45"
              strokeWidth="2" />
          </g>
        </g>

        <circle
          cx="106"
          cy="88"
          r="19"
          fill="var(--accent)"
          stroke="var(--surface)"
          strokeWidth="3" />

        <path
          d="m98 88 5 5 10-11"
          stroke="var(--on-accent)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round" />
      </svg>

      {filter === "已完成" ? (
        <>
          <h2>
            {t("tasks:noCompletedTasksYet")}
          </h2>

          <p>
            {t("tasks:selectTheCircleBesideATaskToMark")}
          </p>
        </>
      ) : (
        <>
          <h2>
            {t((filter === "全部") ? "tasks:noTasksYet" : "tasks:noPendingTasks")}
          </h2>

          <p>
            <span>
              {t("tasks:enterATaskAboveAndPress")}
            </span>

            <kbd>Enter</kbd>

            <span>
              {t("tasks:addTask")}
            </span>
          </p>
        </>
      )}
    </div>
  );
}
