import {
  Check,
  Circle
} from "lucide-react";

import t from "@/i18";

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
      aria-label={t("calendar:selectedMonthStatistics")}>
      {!compact && t("calendar:monthValue", {
        value1: month
      })}

      <span title={t((workdays.estimated) ? "calendar:completeHolidayAdjustmentsAreUnavailableEstimatedUsingWeekdays" : "calendar:includesHolidaysAndWorkdayAdjustments")}>
        {t((workdays.estimated) ? "calendar:estimatedWorkdays" : "calendar:workdays")}

        <b>
          {t("calendar:days", {
            value1: String(workdays.count)
          })}
        </b>
      </span>

      {count !== undefined && (
        <span className={styles.appointment}>
          <span>
            {t("calendar:events")}
          </span>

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

            {t("calendar:pending")}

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

            {t("calendar:completed")}

            <b>
              {done}
            </b>
          </span>
        </>
      )}
    </div>
  );
}
