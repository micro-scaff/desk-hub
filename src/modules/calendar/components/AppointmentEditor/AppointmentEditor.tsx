import {
  useState
} from "react";
import type {
  FormEvent,
  ReactElement
} from "react";

import AppointmentFields from "../AppointmentFields/AppointmentFields";
import type {
  IAppointment,
  IEditor
} from "../../types";
import {
  titleLimit
} from "../../utils";
import styles from "./AppointmentEditor.module.css";

interface IEditorProps {
  editor: IEditor;
  saving: boolean;
  cancel: () => void;
  save: (item: IAppointment) => Promise<void>;
}

const headings = {
  create: "新建日程",
  edit: "编辑日程",
  delete: "删除日程"
};

export default function AppointmentEditor({
  editor, saving, save, cancel
}: IEditorProps): ReactElement {
  const [
    draft,
    setDraft
  ] = useState(editor.item);

  const [
    allDay,
    setAllDay
  ] = useState(!editor.item.time);

  const [
    error,
    setError
  ] = useState(false);

  const deleting = editor.action === "delete";

  const title = draft.title.trim();

  const tooLong = !deleting && title.length > titleLimit;

  const disabled = saving || tooLong || (!deleting && !title);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();

    if (disabled) {
      return;
    }

    setError(false);

    try {
      await save({
        ...draft,
        date: editor.item.date,
        title,
        time: allDay ? "" : draft.time
      });
    } catch {
      setError(true);
    }
  }

  return (
    <form
      className={styles.editor}
      aria-labelledby="appointment-title"
      onSubmit={submit}>
      <h2 id="appointment-title">
        {headings[editor.action]}
      </h2>

      {deleting ? (
        <div className={styles.confirm}>
          <time dateTime={draft.date}>
            {`${draft.date} · ${draft.time || "全天"}`}
          </time>

          <p>
            {draft.title || "无标题日程"}
          </p>

          <span>删除后无法恢复。</span>
        </div>
      ) : (
        <AppointmentFields
          draft={{
            ...draft,
            date: editor.item.date
          }}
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
          autoFocus={deleting}
          title="取消 (Esc)"
          onClick={cancel}
          disabled={saving}>
          取消
        </button>

        <button
          type="submit"
          className={deleting ? "btn danger" : "btn primary"}
          disabled={disabled}>
          {deleting ? "确认删除" : "保存"}
        </button>
      </footer>
    </form>
  );
}
