import {
  Check,
  Circle
} from "lucide-react";

import type {
  IAppointment,
  ICalendarDay,
  ITaskDay
} from "../../types";
import styles from "./MonthStats.module.css";

interface IStats {
  month: number;
  days: ICalendarDay[];
  appointments?: IAppointment[];
  grouped: ReadonlyMap<string, ITaskDay>;
}

/** 补齐首尾周的相邻月份仍显示每日标记，但不重复统计。 */
export default function MonthStats({
  month, days, appointments, grouped
}: IStats): React.JSX.Element {
  let pending = 0;

  let done = 0;

  const current = new Set<string>();

  for (const day of days) {
    if (day.outside) {
      continue;
    }

    current.add(day.key);
    const due = grouped.get(day.key);

    pending += due?.pending ?? 0;
    done += due?.done ?? 0;
  }

  const count = appointments?.filter(item => {
    return current.has(item.date);
  }).length;

  return (
    <div
      className={styles.stats}
      role="group"
      aria-label="所选月份统计">
      {`${month} 月`}

      {count !== undefined && (
        <span className={styles.appointment}>
          <span>日程</span>

          <b>
            {count}
          </b>
        </span>
      )}

      <span>
        <Circle
          size={11}
          strokeWidth={3.5}
          color="var(--pending-task)"
          aria-hidden />
        待完成

        <b>
          {pending}
        </b>
      </span>

      <span>
        <Check
          size={15}
          strokeWidth={3}
          color="var(--done-task)"
          aria-hidden />
        已完成

        <b>
          {done}
        </b>
      </span>
    </div>
  );
}
