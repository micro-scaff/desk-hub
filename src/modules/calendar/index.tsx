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
  AppointmentDialog,
  MonthGrid,
  MonthToolbar
} from "./components";
import {
  newAppointment,
  readAppointments,
  saveAppointment
} from "./services";
import type {
  IAppointment,
  IEditor
} from "./types";
import {
  monthGrid,
  solarDate
} from "./utils";
import {
  useToday
} from "./hooks/useToday";
import styles from "./calendar.module.css";

export default function Calendar({
  active = true
}: { active?: boolean }): ReactElement {
  const today = useToday(active);

  const [
    pickedDate,
    setPickedDate
  ] = useState<string>();

  // 默认跟随北京时间跨日。手动查看其他日期时保持选中，回到今天后恢复跟随。
  const selected = pickedDate ?? today;

  function selectDate(key: string): void {
    setPickedDate(key === today ? undefined : key);
  }

  const [
    appointments,
    setAppointments
  ] = useState<IAppointment[]>();

  const [
    loadError,
    setLoadError
  ] = useState(false);

  const [
    editor,
    setEditor
  ] = useState<IEditor>();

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

    const next = await saveAppointment(appointments, {
      action: editor.action,
      item
    });

    setAppointments(next);
    selectDate(item.date);
    setEditor(undefined);
  }

  if (!current) {
    return <p role="alert">无法显示所选日期。</p>;
  }

  return (
    <section className={styles.calendar}>
      <header>
        <h1>中国日历</h1>

        <button
          className="btn primary"
          disabled={!appointments}
          onClick={() => {
            return setEditor(newAppointment(selected));
          }}>
          <Plus />
          新建日程
        </button>
      </header>

      <div className={styles.sheet}>
        <div className={styles.month}>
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

        <Agenda
          month={month}
          day={current}
          appointments={appointments}
          open={setEditor}
          retry={loadError ? () => {
            setLoadError(false);
            load();
          } : undefined} />
      </div>

      {editor && (
        <AppointmentDialog
          editor={editor}
          active={active}
          save={save}
          cancel={() => {
            return setEditor(undefined);
          }} />
      )}
    </section>
  );
}
