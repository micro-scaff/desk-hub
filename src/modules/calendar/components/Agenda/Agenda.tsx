import type {
  ReactElement
} from "react";

import {
  Plus
} from "lucide-react";

import t from "@/i18";

import AppointmentList from "../AppointmentList/AppointmentList";
import TaskAgenda from "../TaskAgenda/TaskAgenda";
import {
  newAppointment
} from "../../services";
import type {
  IAppointment,
  ICalendarDay,
  ICalendarTasks,
  ITaskDay,
  IEditor
} from "../../types";
import calendar from "../../calendar.module.css";
import styles from "./Agenda.module.css";

interface IAgendaProps {
  day: ICalendarDay;
  month: number;
  appointments?: IAppointment[];
  tasks?: ICalendarTasks;
  due?: ITaskDay;
  open: (editor: IEditor) => void;
  retry?: () => void;
}

/**
 * 在所选日期的详情栏展示日程和到期待办。
 * @param props 日期、事项数据及日程操作。
 * @param props.day 选中日期。
 * @param props.month 所选月份。
 * @param props.appointments 日程记录。
 * @param props.tasks 待办数据及操作。
 * @param props.due 当天到期的待办。
 * @param props.open 打开日程编辑器的回调。
 * @param props.retry 日程读取失败后的重试回调。
 * @returns 日期详情栏。
 */
export default function Agenda({
  day, month, appointments, tasks, due, open, retry
}: IAgendaProps): ReactElement {
  const showTasks = Boolean(due || tasks?.message);

  // 全天日程的时间为空字符串，按 HH:mm 排序时会排在所有定时日程前面。
  const agenda = appointments?.filter(item => {
    return item.date === day.key;
  }).
      toSorted((a, b) => {
        return a.time.localeCompare(b.time);
      });

  return (
    <aside className={styles.details}>
      <header>
        <h2>
          {t("calendar:text", {
            value1: String(month),
            value2: String(day.day)
          })}
        </h2>

        <span>
          {day.weekday}
        </span>
      </header>

      <p>
        {`${day.lunarYear} · ${day.lunarDate}`}
      </p>

      {day.festivals && (
        <p className={styles.festival}>
          {day.festivals}
        </p>
      )}

      {day.status && (
        <span data-status={day.status}>
          {day.holidayEstimated ? t("calendar:reference") : ""}
          {t((day.status === "休") ? "calendar:holiday" : "calendar:adjustedWorkday")}
        </span>
      )}

      {day.status === undefined && (
        <p>
          {t("calendar:completeHolidayAdjustmentsAreUnavailableForThisYear")}
        </p>
      )}

      <h3>
        {t("calendar:dailyEvents")}

        {showTasks && agenda?.length === 0 && (
          <button
            className={styles.add}
            onClick={() => {
              open(newAppointment(day.key));
            }}>
            <Plus
              size={14}
              aria-hidden />

            {t("calendar:addEvent")}
          </button>
        )}

        {agenda && agenda.length > 0 && (
          <span>
            {t("calendar:items", {
              value1: String(agenda.length)
            })}
          </span>
        )}
      </h3>

      {retry ? (
        <div
          className={showTasks ? styles.error : calendar.empty}
          role="alert">
          <span>
            {t("calendar:couldNotLoadEvents")}
          </span>

          <button
            className="btn"
            onClick={retry}>
            {t("calendar:retry")}
          </button>
        </div>
      ) : agenda && (!showTasks || agenda.length > 0) && (
        <AppointmentList
          date={day.key}
          items={agenda}
          open={open} />
      )}

      {tasks && showTasks && (
        <TaskAgenda
          tasks={tasks}
          due={due} />
      )}
    </aside>
  );
}
