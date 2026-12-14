import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore
} from "react";
import type {
  ReactElement
} from "react";

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus
} from "lucide-react";

import {
  Agenda,
  AppointmentDialog
} from "./Agenda";
import type {
  IEditor
} from "./Agenda";
import {
  readAppointments
} from "./appointments";
import type {
  IAppointment
} from "./appointments";
import {
  chinaToday,
  maxDate,
  minDate,
  monthGrid,
  solarDate
} from "./month";
import styles from "./calendar.module.css";

const weekdays = [
  "一",
  "二",
  "三",
  "四",
  "五",
  "六",
  "日"
];

const firstYear = Number(minDate.slice(0, 4));

const lastYear = Number(maxDate.slice(0, 4));

const years = Array.from({
  length: lastYear - firstYear + 1
}, (_value, i) => {
  return firstYear + i;
});

const months = Array.from({
  length: 12
}, (_value, i) => {
  return i + 1;
});

function subscribeToDate(refresh: () => void): () => void {
  const timer = window.setInterval(refresh, 60_000);

  window.addEventListener("focus", refresh);

  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", refresh);
  };
}

function inactiveDate(): () => void {
  return () => {

    // The hidden calendar has no timer or focus listener to remove.
  };
}

export default function Calendar({
  active = true
}: { active?: boolean }): ReactElement {
  const today = useSyncExternalStore(active ? subscribeToDate : inactiveDate, chinaToday);

  const [
    selected,
    setSelected
  ] = useState(today);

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

  const agenda = appointments?.filter(item => {
    return item.date === selected;
  }).
      toSorted((a, b) => {
        return a.time.localeCompare(b.time);
      });

  function load(): void {
    readAppointments().then(setAppointments).catch(() => {
      return setLoadError(true);
    });
  }

  useEffect(load, []);

  function shiftMonth(offset: number): void {
    setSelected(date.nextMonth(offset).toYmd());
  }

  function create(): void {
    setEditor({
      action: "create",
      item: {
        id: crypto.randomUUID(),
        date: selected,
        title: "",
        time: ""
      }
    });
  }

  async function save(item: IAppointment): Promise<void> {
    if (!editor || !appointments) {
      return;
    }

    const next = appointments.filter(entry => {
      return entry.id !== item.id;
    });

    if (editor.action !== "delete") {
      next.push(item);
    }

    await window.deskHub.writeData("calendar", next);
    setAppointments(next);
    setSelected(item.date);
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
          onClick={create}>
          <Plus />
          新建日程
        </button>
      </header>

      <div className={styles.sheet}>
        <div className={styles.month}>
          <div className={styles.toolbar}>
            <label>
              {`${year}年`}
              {" "}
              <ChevronDown size={14} />

              <select
                aria-label="年份"
                value={year}
                onChange={event => {
                  return shiftMonth((Number(event.target.value) - year) * 12);
                }}>
                {years.map(y => {
                  return (
                    <option
                      key={y}
                      value={y}>
                      {`${y}年`}
                    </option>
                  );
                })}
              </select>
            </label>

            <label>
              {`${month}月`}
              {" "}
              <ChevronDown size={14} />

              <select
                aria-label="月份"
                value={month}
                onChange={event => {
                  return shiftMonth(Number(event.target.value) - month);
                }}>
                {months.map(m => {
                  return (
                    <option
                      key={m}
                      value={m}>
                      {`${m}月`}
                    </option>
                  );
                })}
              </select>
            </label>

            <button
              className={styles.icon}
              aria-label="上个月"
              disabled={year === firstYear && month === 1}
              onClick={() => {
                return shiftMonth(-1);
              }}>
              <ChevronLeft size={18} />
            </button>

            <button
              className="btn"
              onClick={() => {
                return setSelected(chinaToday());
              }}>
              今天
            </button>

            <button
              className={styles.icon}
              aria-label="下个月"
              disabled={year === lastYear && month === 12}
              onClick={() => {
                return shiftMonth(1);
              }}>
              <ChevronRight size={18} />
            </button>
          </div>

          <div className={styles.weekdays}>
            {weekdays.map(name => {
              return (
                <span key={name}>
                  {`周${name}`}
                </span>
              );
            })}
          </div>

          <div className={styles.grid}>
            {days.map(day => {
              return (
                <button
                  key={day.key}
                  disabled={day.key < minDate || day.key > maxDate}
                  aria-label={[
                    day.key,
                    day.weekday,
                    day.festivals,
                    day.status,
                    marked.has(day.key) && "有日程"
                  ].filter(Boolean).join(" ")}
                  aria-pressed={day.key === selected}
                  aria-current={day.key === today ? "date" : undefined}
                  data-outside={day.outside}
                  onClick={() => {
                    return setSelected(day.key);
                  }}>
                  <strong>
                    {day.day}
                  </strong>

                  <span className={day.festivals ? styles.festival : undefined}>
                    {day.label}
                  </span>

                  {day.status && (
                    <small data-status={day.status}>
                      {day.status}
                    </small>
                  )}

                  {marked.has(day.key) && <i />}
                </button>
              );
            })}
          </div>
        </div>

        <aside className={styles.details}>
          <header>
            <h2>
              {`${month}月${current.day}日`}
            </h2>

            <span>
              {current.weekday}
            </span>
          </header>

          <p>
            {`${current.lunarYear} · ${current.lunarDate}`}
          </p>

          {current.festivals && (
            <p className={styles.festival}>
              {current.festivals}
            </p>
          )}

          {current.status && (
            <span data-status={current.status}>
              {current.status === "休" ? "放假" : "调休上班"}
            </span>
          )}

          {current.status === undefined && <p>该年暂无调休数据</p>}
          <h3>当日日程</h3>

          {loadError ? (
            <div
              className={styles.empty}
              role="alert">
              <span>日程读取失败</span>

              <button
                className="btn"
                onClick={() => {
                  setLoadError(false);
                  load();
                }}>
                重试
              </button>
            </div>
          ) : agenda && (
            <Agenda
              items={agenda}
              open={setEditor} />
          )}
        </aside>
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
