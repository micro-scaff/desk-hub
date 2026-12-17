import type {
  ReactElement
} from "react";

import AppointmentList from "../AppointmentList/AppointmentList";
import type {
  IAppointment,
  ICalendarDay,
  IEditor
} from "../../types";
import calendar from "../../calendar.module.css";
import styles from "./Agenda.module.css";

interface IAgendaProps {
  day: ICalendarDay;
  month: number;
  appointments?: IAppointment[];
  open: (editor: IEditor) => void;
  retry?: () => void;
}

export default function Agenda({
  day, month, appointments, open, retry
}: IAgendaProps): ReactElement {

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

      <h3>
        当日日程
        {agenda && agenda.length > 0 && (
          <span>
            {`${agenda.length} 项`}
          </span>
        )}
      </h3>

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
          date={day.key}
          items={agenda}
          open={open} />
      )}
    </aside>
  );
}
