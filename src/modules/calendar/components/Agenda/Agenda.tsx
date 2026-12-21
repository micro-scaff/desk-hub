import {
  useState
} from "react";
import type {
  ReactElement
} from "react";

import {
  ChevronDown,
  Plus
} from "lucide-react";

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

export default function Agenda({
  day, month, appointments, tasks, due, open, retry
}: IAgendaProps): ReactElement {
  const [
    folded,
    setFolded
  ] = useState(false);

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
        {showTasks && agenda?.length ? (
          <button
            type="button"
            aria-expanded={!folded}
            onClick={() => {
              setFolded(!folded);
            }}>
            当日日程
            <ChevronDown
              size={15}
              aria-hidden />
          </button>
        ) : "当日日程"}

        {showTasks && agenda?.length === 0 && (
          <button
            className={styles.add}
            onClick={() => {
              open(newAppointment(day.key));
            }}>
            <Plus
              size={14}
              aria-hidden />
            添加日程
          </button>
        )}

        {agenda && agenda.length > 0 && (
          <span>
            {`${agenda.length} 项`}
          </span>
        )}
      </h3>

      {retry ? (
        <div
          className={showTasks ? styles.error : calendar.empty}
          role="alert">
          <span>日程读取失败</span>

          <button
            className="btn"
            onClick={retry}>
            重试
          </button>
        </div>
      ) : agenda && (!showTasks || (!folded && agenda.length > 0)) && (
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
