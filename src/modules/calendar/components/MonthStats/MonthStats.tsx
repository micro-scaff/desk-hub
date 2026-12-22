import {
  Check,
  Circle
} from "lucide-react";

import type {
  IAppointment,
  ICalendarDay,
  ITaskDay
} from "../../types";
import countWorkdays from "../../utils/countWorkdays";
import styles from "./MonthStats.module.css";

interface IStats {
  compact?: boolean;
  month: number;
  days: ICalendarDay[];
  appointments?: IAppointment[];
  grouped?: ReadonlyMap<string, ITaskDay>;
}

/**
 * 展示所选月份的工作日、日程和待办数量。
 * @param props 月历与各类事项数据。
 * @param props.compact 是否在编辑侧栏中显示。
 * @param props.month 所选月份。
 * @param props.days 月历日期。
 * @param props.appointments 日程记录。
 * @param props.grouped 按日期分组的待办。
 * @returns 月份统计栏。
 */
export default function MonthStats({
  compact = false, month, days, appointments, grouped
}: IStats): React.JSX.Element {
  let pending = 0;

  let done = 0;

  const current = new Set<string>();

  for (const day of days) {
    if (day.outside) {
      continue;
    }

    current.add(day.key);
    const due = grouped?.get(day.key);

    pending += due?.pending ?? 0;
    done += due?.done ?? 0;
  }

  const count = appointments?.filter(item => {
    return current.has(item.date);
  }).length;

  const workdays = countWorkdays(days);

  return (
    <div
      className={styles.stats}
      data-compact={compact}
      role="group"
      aria-label="所选月份统计">
      {!compact && `${month} 月`}

      <span title={workdays.estimated ? "该年暂无完整调休安排，按普通工作日及参考标记估算" : "包含节假日和调休安排"}>
        {workdays.estimated ? "工作日约" : "工作日"}

        <b>
          {`${workdays.count} 天`}
        </b>
      </span>

      {count !== undefined && (
        <span className={styles.appointment}>
          <span>日程</span>

          <b>
            {count}
          </b>
        </span>
      )}

      {grouped && (
        <>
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
        </>
      )}
    </div>
  );
}
