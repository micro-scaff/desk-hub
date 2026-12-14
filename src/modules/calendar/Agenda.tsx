import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  FormEvent,
  ReactElement
} from "react";

import {
  CalendarDays,
  Pencil,
  Trash2,
  X
} from "lucide-react";

import {
  maxDate,
  minDate
} from "./month";
import type {
  IAppointment
} from "./appointments";
import styles from "./calendar.module.css";

interface IAgendaProps {
  items: IAppointment[];
  open: (editor: IEditor) => void;
}

interface IEditorProps {
  editor: IEditor;
  active: boolean;
  cancel: () => void;
  save: (item: IAppointment) => Promise<void>;
}

const headings = {
  create: "新建日程",
  edit: "编辑日程",
  delete: "删除日程"
};

export interface IEditor {
  action: "create" | "edit" | "delete";
  item: IAppointment;
}

export function Agenda({
  items, open
}: IAgendaProps): ReactElement {
  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        <CalendarDays
          size={29}
          strokeWidth={1.5} />
        当天暂无日程
      </div>
    );
  }

  return (
    <ul className={styles.items}>
      {items.map(item => {
        return (
          <li key={item.id}>
            <div>
              <time dateTime={item.time || item.date}>
                {item.time || "全天"}
              </time>

              <p>
                {item.title}
              </p>
            </div>

            <button
              className={styles.icon}
              title="编辑日程"
              aria-label={`编辑日程 ${item.title}`}
              onClick={() => {
                return open({
                  action: "edit",
                  item
                });
              }}>
              <Pencil size={15} />
            </button>

            <button
              className={styles.icon}
              title="删除日程"
              aria-label={`删除日程 ${item.title}`}
              onClick={() => {
                return open({
                  action: "delete",
                  item
                });
              }}>
              <Trash2 size={15} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function AppointmentDialog({
  editor, active, cancel, save
}: IEditorProps): ReactElement {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [
    draft,
    setDraft
  ] = useState(editor.item);

  const [
    allDay,
    setAllDay
  ] = useState(!editor.item.time);

  const [
    saving,
    setSaving
  ] = useState(false);

  const [
    error,
    setError
  ] = useState(false);

  const deleting = editor.action === "delete";

  useEffect(() => {
    const element = dialogRef.current;

    if (!element || !active) {
      return;
    }

    element.showModal();

    return () => {
      return element.close();
    };
  }, [
    active
  ]);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    const title = draft.title.trim();

    if (saving || (!deleting && !title)) {
      return;
    }

    setSaving(true);
    setError(false);

    try {
      await save({
        ...draft,
        title,
        time: allDay ? "" : draft.time
      });
    } catch {
      setError(true);
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="appointment-title"
      onCancel={event => {
        event.preventDefault();

        if (!saving) {
          cancel();
        }
      }}>
      <form onSubmit={submit}>
        <header>
          <h2 id="appointment-title">
            {headings[editor.action]}
          </h2>

          <button
            className={styles.icon}
            type="button"
            aria-label="关闭"
            onClick={cancel}
            disabled={saving}>
            <X size={17} />
          </button>
        </header>

        {deleting ? (
          <p>
            {`确定删除「${draft.title}」吗？`}
          </p>
        ) : (
          <fieldset disabled={saving}>
            <label>
              <span>标题</span>

              <input
                autoFocus
                required
                maxLength={100}
                placeholder="输入日程标题"
                value={draft.title}
                onChange={event => {
                  return setDraft({
                    ...draft,
                    title: event.target.value
                  });
                }} />
            </label>

            <label>
              <span>日期</span>

              <input
                type="date"
                required
                min={minDate}
                max={maxDate}
                value={draft.date}
                onChange={event => {
                  return setDraft({
                    ...draft,
                    date: event.target.value
                  });
                }} />
            </label>

            <label className={styles.allDay}>
              <input
                type="checkbox"
                checked={allDay}
                onChange={event => {
                  setAllDay(event.target.checked);

                  if (!draft.time) {
                    setDraft({
                      ...draft,
                      time: "09:00"
                    });
                  }
                }} />

              <span>全天</span>
            </label>

            {!allDay && (
              <label>
                <span>时间</span>

                <input
                  type="time"
                  required
                  value={draft.time}
                  onChange={event => {
                    return setDraft({
                      ...draft,
                      time: event.target.value
                    });
                  }} />
              </label>
            )}
          </fieldset>
        )}

        {error && (
          <p
            role="alert"
            className={styles.error}>
            保存失败，请重试。
          </p>
        )}

        <footer>
          <button
            type="button"
            className="btn"
            onClick={cancel}
            disabled={saving}>
            取消
          </button>

          <button
            type="submit"
            className={deleting ? `btn ${styles.remove}` : "btn primary"}
            disabled={saving || (!deleting && !draft.title.trim())}>
            {deleting ? "删除" : "保存"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
