import type {
  JSX
} from "react";

import {
  SearchX
} from "lucide-react";

import styles from "./TaskEmpty.module.css";

interface IEmptyProps {
  filter: string;
  searching: boolean;
  otherMatches: number;
  clear: () => void;
}

export default function TaskEmpty({
  filter, searching, otherMatches, clear
}: IEmptyProps): JSX.Element {
  if (searching) {
    return (
      <div className={styles.empty}>
        <SearchX
          size={40}
          strokeWidth={1.5}
          aria-hidden />

        <h2>
          {otherMatches ? `「${filter}」中没有匹配的待办` : "没有匹配的待办"}
        </h2>

        <button
          className="btn"
          onClick={clear}>
          {otherMatches ? `查看全部 ${otherMatches} 条匹配结果` : "清除搜索"}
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
          <h2>还没有已完成的事项</h2>
          <p>勾选待办左侧的圆圈，完成的事项就会显示在这里。</p>
        </>
      ) : (
        <>
          <h2>
            {filter === "全部" ? "还没有待办事项" : "没有待完成的事项"}
          </h2>

          <p>
            <span>在上方输入内容，按</span>
            <kbd>Enter</kbd>
            <span>添加待办</span>
          </p>
        </>
      )}
    </div>
  );
}
