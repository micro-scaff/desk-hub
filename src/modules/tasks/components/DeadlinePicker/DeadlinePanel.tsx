import type {
  JSX
} from "react";

import {
  Bell
} from "lucide-react";

import t from "@/i18";
import {
  TimeField
} from "@/shared/components";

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
  [
    "15 分钟后",
    "tasks:afterQuarterHour"
  ],
  [
    "1 小时后",
    "tasks:afterHour"
  ],
  [
    "明天 09:00",
    "tasks:tomorrowMorning"
  ]
] as const;

/**
 * 组合日期、时分和相对时间快捷选项。
 * @param props 时间草稿、当前时间和选择操作。
 * @returns 截止时间设置面板。
 */
export default function DeadlinePanel(props: IPanelProps): JSX.Element {
  const {
    id, custom, now, update, choose, close
  } = props;

  return (
    <div
      id={id}
      className={styles.panel}
      tabIndex={-1}
      role="group"
      aria-label={t("tasks:selectDueTime")}>
      <DeadlineCalendar
        value={custom.slice(0, 10)}
        now={now}
        change={date => {
          update(`${date}T${custom.slice(11, 16)}`);
        }} />

      <div className={styles.options}>
        <strong aria-live="polite">
          {t("tasks:dueTime", {
            value1: String(formatDeadline(custom, now))
          })}
        </strong>

        <TimeField
          label={t("tasks:dueTime2")}
          value={custom.slice(11, 16)}
          onChange={time => {
            update(`${custom.slice(0, 10)}T${time}`);
          }} />

        <div className={styles.shortcuts}>
          {shortcuts.map(([
            preset,
            label
          ]) => {
            return (
              <button
                type="button"
                key={t(label)}
                onClick={() => {
                  choose(quickDeadline(preset, Date.now()));
                }}>
                {t(label)}
              </button>
            );
          })}
        </div>

        <p>
          <Bell
            size={14}
            aria-hidden />

          {t((Date.parse(custom) <= now) ? "tasks:theTimeHasPassedNoReminderWillBe" : "tasks:deskhubSendsASystemNotificationWhenDueWhile")}
        </p>

        <footer>
          <button
            type="button"
            className="btn"
            onClick={close}>
            {t("tasks:cancel")}
          </button>

          <button
            type="button"
            className="btn primary"
            onClick={() => {
              choose(custom);
            }}>
            {t("tasks:confirm")}
          </button>
        </footer>
      </div>
    </div>
  );
}
