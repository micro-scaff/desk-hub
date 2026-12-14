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
  X
} from "lucide-react";

import AppointmentFields from "../AppointmentFields/AppointmentFields";
import type {
  IAppointment,
  IEditor
} from "../../types";
import {
  titleLimit
} from "../../utils";
import calendar from "../../calendar.module.css";
import styles from "./AppointmentDialog.module.css";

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

export default function AppointmentDialog({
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

  const title = draft.title.trim();

  const tooLong = !deleting && title.length > titleLimit;

  const disabled = saving || tooLong || (!deleting && !title);

  useEffect(() => {

    // 切换页面时关闭原生模态框，回到日历后可继续编辑同一份草稿。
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

    if (disabled) {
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
            className={calendar.icon}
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
          <AppointmentFields
            draft={draft}
            setDraft={setDraft}
            allDay={allDay}
            setAllDay={setAllDay}
            saving={saving} />
        )}

        {(error || tooLong) && (
          <p
            role="alert"
            className={styles.error}>
            {tooLong ? `日程标题不能超过 ${titleLimit} 个字符。` : "保存失败，请重试。"}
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
            disabled={disabled}>
            {deleting ? "删除" : "保存"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
