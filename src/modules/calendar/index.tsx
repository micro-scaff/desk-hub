import {
  useMemo
} from "react";
import type {
  ReactElement
} from "react";

import {
  Plus,
  Maximize2,
  Minimize2
} from "lucide-react";

import {
  Agenda,
  AppointmentEditor,
  MonthGrid,
  MonthStats,
  MonthToolbar
} from "./components";
import {
  newAppointment
} from "./services";
import type {
  ICalendarTasks
} from "./types";
import {
  monthGrid,
  solarDate
} from "./utils";
import {
  useToday
} from "./hooks/useToday";
import groupTasks from "./utils/groupTasks";
import useAppointments from "./hooks/useAppointments";
import useCalendarSelection from "./hooks/useCalendarSelection";
import styles from "./calendar.module.css";

interface ICalendarProps {
  active?: boolean;
  tasks?: ICalendarTasks;
}

export default function Calendar({
  active = true, tasks
}: ICalendarProps): ReactElement {
  const today = useToday(active);

  const {
    selected, selectDate, editor, open, close, createRef, wide, setWide
  } = useCalendarSelection(today);

  const {
    appointments, saving, save, retry
  } = useAppointments(editor, close);

  const grouped = useMemo(() => {
    return groupTasks(tasks?.items ?? []);
  }, [
    tasks?.items
  ]);

  const date = solarDate(selected);

  const month = date.getMonth();

  const year = date.getYear();

  // 同月内选择不同日期时复用已计算的农历和节气数据。
  const days = useMemo(() => {
    return monthGrid(year, month);
  }, [
    year,
    month
  ]);

  const current = days.find(day => {
    return day.key === selected;
  });

  if (!current) {
    return <p role="alert">无法显示所选日期。</p>;
  }

  const marked = new Set(appointments?.map(item => {
    return item.date;
  }));

  const writing = Boolean(editor && editor.action !== "delete");

  const Expand = wide ? Minimize2 : Maximize2;

  return (
    <section className={styles.calendar}>
      <header>
        <h1>日历</h1>

        {tasks && !writing && !tasks.retry && (
          <MonthStats
            month={month}
            days={days}
            appointments={appointments}
            grouped={grouped} />
        )}

        {writing ? (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setWide(!wide);
            }}>
            <Expand aria-hidden />
            {wide ? "显示月历" : "展开编辑区"}
          </button>
        ) : (
          <button
            ref={createRef}
            className="btn primary"
            disabled={!appointments || Boolean(editor)}
            onClick={() => {
              return open(newAppointment(selected));
            }}>
            <Plus />
            新建日程
          </button>
        )}
      </header>

      <div
        className={styles.sheet}
        data-writing={writing}
        data-wide={wide}>
        <div
          className={styles.month}
          inert={saving || editor?.action === "delete"}>
          <MonthToolbar
            date={date}
            onSelect={selectDate} />

          <MonthGrid
            days={days}
            today={today}
            selected={selected}
            marked={marked}
            grouped={grouped}
            onSelect={selectDate} />
        </div>

        {editor ? (
          <AppointmentEditor
            key={editor.item.id}
            editor={editor}
            saving={saving}
            save={save}
            cancel={() => {
              close();
            }} />
        ) : (
          <Agenda
            key={selected}
            tasks={tasks}
            due={grouped.get(selected)}
            month={month}
            day={current}
            appointments={appointments}
            open={open}
            retry={retry} />
        )}
      </div>
    </section>
  );
}
