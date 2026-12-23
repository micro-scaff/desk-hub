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

import t from "@/i18";

import type ICalendarProps from "./ICalendarPropsindex";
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
import {
  monthGrid,
  solarDate
} from "./utils";
import {
  useToday
} from "./hooks/useToday";
import groupTasks from "./utils/groupTasks";
import useHolidayMonth from "./hooks/useHolidayMonth";
import useAppointments from "./hooks/useAppointments";
import useCalendarSelection from "./hooks/useCalendarSelection";
import styles from "./calendar.module.css";

/**
 * 日历页面，负责日期切换和日程、待办的展示。
 * @param props 页面状态和待办数据。
 * @param props.active 页面是否激活。
 * @param props.tasks 待办数据与更新操作。
 * @returns 日历页面。
 */
export default function Calendar({
  active = true, tasks
}: ICalendarProps): ReactElement {
  const today = useToday(active);

  const {
    selected, selectDate, editor, open, close, createRef, wide, setWide
  } = useCalendarSelection(today);

  const {
    appointments, saving, save, retry
  } = useAppointments(editor, close, open);

  const grouped = useMemo(() => {
    return groupTasks(tasks?.items ?? []);
  }, [
    tasks?.items
  ]);

  const date = solarDate(selected);

  const month = date.getMonth();

  const year = date.getYear();

  const network = useHolidayMonth(year, month, active);

  // 同月内选择不同日期时复用已计算的农历和节气数据。
  const days = useMemo(() => {
    return monthGrid(year, month, network);
  }, [
    year,
    month,
    network
  ]);

  const current = days.find(day => {
    return day.key === selected;
  });

  if (!current) {
    return (
      <p role="alert">
        {t("calendar:cannotDisplayTheSelectedDate")}
      </p>
    );
  }

  const marked = new Set(appointments?.map(item => {
    return item.date;
  }));

  const writing = Boolean(editor && editor.action !== "delete");

  const Expand = wide ? Minimize2 : Maximize2;

  return (
    <section className={styles.calendar}>
      <header>
        <h1>
          {t("calendar:calendar")}
        </h1>

        {!writing && (
          <MonthStats
            month={month}
            days={days}
            appointments={appointments}
            grouped={tasks && !tasks.retry ? grouped : undefined} />
        )}

        {writing ? (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setWide(!wide);
            }}>
            <Expand aria-hidden />
            {t((wide) ? "calendar:showCalendar" : "calendar:expandEditor")}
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
            {t("calendar:newEvent")}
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
            today={today}
            onSelect={selectDate} />

          <MonthGrid
            compact={writing}
            days={days}
            today={today}
            selected={selected}
            marked={marked}
            grouped={grouped}
            onSelect={selectDate} />

          {writing && (
            <MonthStats
              compact
              month={month}
              days={days}
              appointments={appointments}
              grouped={tasks && !tasks.retry ? grouped : undefined} />
          )}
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
