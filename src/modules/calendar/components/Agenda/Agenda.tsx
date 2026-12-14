import type {
  ReactElement
} from "react";

import {
  AppointmentList
} from "../AppointmentList/AppointmentList";
import type {
  IAppointment,
  IEditor
} from "../../services/appointments";
import type {
  ICalendarDay
} from "../../utils/month";
import calendar from "../../calendar.module.css";
import styles from "./Agenda.module.css";

interface IAgendaProps {
  day: ICalendarDay;
  month: number;
  appointments?: IAppointment[];
  open: (editor: IEditor) => void;
  retry?: () => void;
}

export function Agenda({
  day, month, appointments, open, retry
}: IAgendaProps): ReactElement {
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
          {`${month}月${day.day}日`}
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
          {day.status === "休" ? "放假" : "调休上班"}
        </span>
      )}

      {day.status === undefined && <p>该年暂无调休数据</p>}
      <h3>当日日程</h3>

      {retry ? (
        <div
          className={calendar.empty}
          role="alert">
          <span>日程读取失败</span>

          <button
            className="btn"
            onClick={retry}>
            重试
          </button>
        </div>
      ) : agenda && (
        <AppointmentList
          items={agenda}
          open={open} />
      )}
    </aside>
  );
}
