import type {
  JSX
} from "react";

import {
  Bell
} from "lucide-react";

import TimeField from "@/shared/components/TimeField/TimeField";

import {
  formatDeadline,
  quickDeadline
} from "../../utils";
import DeadlineCalendar from "./DeadlineCalendar";
import styles from "./DeadlinePicker.module.css";

interface IPanelProps {
  id: string;
  custom: string;
  now: number;
  update: (next: string) => void;
  choose: (due: string) => void;
  close: () => void;
}

const shortcuts = [
  "15 分钟后",
  "1 小时后",
  "明天 09:00"
] as const;

export default function DeadlinePanel({
  id, custom, now, update, choose, close
}: IPanelProps): JSX.Element {
  return (
    <div
      id={id}
      className={styles.panel}
      tabIndex={-1}
      role="group"
      aria-label="选择截止时间">
      <DeadlineCalendar
        value={custom.slice(0, 10)}
        now={now}
        change={date => {
          update(`${date}T${custom.slice(11, 16)}`);
        }} />

      <div className={styles.options}>
        <strong aria-live="polite">
          {`截止时间 · ${formatDeadline(custom, now)}`}
        </strong>

        <TimeField
          label="截止时间"
          value={custom.slice(11, 16)}
          onChange={time => {
            update(`${custom.slice(0, 10)}T${time}`);
          }} />

        <div className={styles.shortcuts}>
          {shortcuts.map(label => {
            return (
              <button
                type="button"
                key={label}
                onClick={() => {
                  choose(quickDeadline(label, Date.now()));
                }}>
                {label}
              </button>
            );
          })}
        </div>

        <p>
          <Bell
            size={14}
            aria-hidden />

          {Date.parse(custom) <= now ? "时间已过，保存后不会提醒。" : "DeskHub 运行时，到期会发送系统通知。"}
        </p>

        <footer>
          <button
            type="button"
            className="btn"
            onClick={close}>
            取消
          </button>

          <button
            type="button"
            className="btn primary"
            onClick={() => {
              choose(custom);
            }}>
            确定
          </button>
        </footer>
      </div>
    </div>
  );
}
