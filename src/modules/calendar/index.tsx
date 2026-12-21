import {
  useEffect,
  useMemo,
  useState
} from "react";
import type {
  ReactElement
} from "react";

import {
  Plus
} from "lucide-react";

import {
  Agenda,
  AppointmentEditor,
  MonthGrid,
  MonthToolbar
} from "./components";
import {
  newAppointment,
  readAppointments,
  saveAppointment
} from "./services";
import type {
  IAppointment
} from "./types";
import {
  monthGrid,
  solarDate
} from "./utils";
import {
  useToday
} from "./hooks/useToday";
import useCalendarSelection from "./hooks/useCalendarSelection";
import styles from "./calendar.module.css";

export default function Calendar({
  active = true
}: { active?: boolean }): ReactElement {
  const today = useToday(active);

  const {
    selected, selectDate, editor, open, close, createRef
  } = useCalendarSelection(today);

  const [
    appointments,
    setAppointments
  ] = useState<IAppointment[]>();

  const [
    loadError,
    setLoadError
  ] = useState(false);

  const [
    saving,
    setSaving
  ] = useState(false);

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

  const marked = new Set(appointments?.map(item => {
    return item.date;
  }));

  function load(): void {
    readAppointments().then(setAppointments).catch(() => {
      return setLoadError(true);
    });
  }

  useEffect(load, []);

  async function save(item: IAppointment): Promise<void> {
    if (!editor || !appointments) {
      return;
    }

    setSaving(true);

    try {
      const next = await saveAppointment(appointments, {
        action: editor.action,
        item
      });

      setAppointments(next);
      close(item.date);
    } finally {
      setSaving(false);
    }
  }

  if (!current) {
    return <p role="alert">无法显示所选日期。</p>;
  }

  return (
    <section
      className={styles.calendar}
      onKeyDown={event => {
        if (editor && !saving && event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) {
          close();
        }
      }}>
      <header>
        <h1>日历</h1>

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
      </header>

      <div className={styles.sheet}>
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
            onSelect={selectDate} />
        </div>

        {editor ? (
          <AppointmentEditor
            editor={editor}
            saving={saving}
            save={save}
            cancel={() => {
              close();
            }} />
        ) : (
          <Agenda
            month={month}
            day={current}
            appointments={appointments}
            open={open}
            retry={loadError ? () => {
              setLoadError(false);
              load();
            } : undefined} />
        )}
      </div>
    </section>
  );
}
