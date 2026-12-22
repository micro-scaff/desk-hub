import {
  useState
} from "react";
import type {
  FormEvent,
  ReactElement
} from "react";

import t from "@/i18";
import MarkdownField from "@/shared/markdown/components/MarkdownField/MarkdownField";
import useMarkdown from "@/shared/markdown/hooks/useMarkdown";

import AppointmentFields from "../AppointmentFields/AppointmentFields";
import type {
  IAppointment,
  IEditor
} from "../../types";
import {
  titleLimit
} from "../../utils";
import DiscardChanges from "./DiscardChanges";
import useEditorKeys from "./useEditorKeys";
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

  const [
    discard,
    setDiscard
  ] = useState(false);

  const {
    item, action
  } = editor;

  const markdown = useMarkdown(item.subtitle ?? "", Boolean(editor.preview), saving || discard);

  const busy = saving || markdown.images.busy;

  const deleting = action === "delete";

  const title = draft.title.trim();

  const time = allDay ? "" : draft.time;

  const dirty = !deleting && (draft.title !== item.title || draft.date !== item.date || time !== item.time || markdown.text !== (item.subtitle ?? ""));

  const tooLong = !deleting && title.length > titleLimit;

  const disabled = busy || tooLong || (!deleting && !title);

  function leave(): void {
    if (dirty || discard) {
      setDiscard(!discard);
    } else {
      cancel();
    }
  }

  const ref = useEditorKeys(busy, deleting, leave);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();

    if (disabled || discard) {
      return;
    }

    setError(false);

    try {
      await save({
        ...draft,
        date: item.date,
        title,
        time,
        subtitle: markdown.text || (item.subtitle === undefined ? undefined : "")
      });
    } catch {
      setError(true);
    }
  }

  return (
    <form
      className={styles.editor}
      data-delete={deleting}
      ref={ref}
      aria-labelledby="appointment-title"
      onSubmit={submit}>
      <h2 id="appointment-title">
        {headings[action]}
      </h2>

      {deleting ? (
        <div className={styles.confirm}>
          <time dateTime={draft.date}>
            {`${draft.date} · ${draft.time || t("calendar:allDay")}`}
          </time>

          <p>
            {draft.title || "无标题日程"}
          </p>

          <span>
            {t((draft.subtitle) ? "calendar:theSubtitleWillAlsoBeDeletedImageResources" : "calendar:deletionCannotBeUndone")}
          </span>
        </div>
      ) : (
        <>
          <AppointmentFields
            date={item.date}
            draft={draft}
            setDraft={setDraft}
            allDay={allDay}
            setAllDay={setAllDay}
            saving={saving || discard} />

          <MarkdownField
            {...markdown}
            label={t("calendar:subtitle")}
            placeholder={"记录日程详情、会议纪要或待办清单…\n可粘贴或拖入图片"} />
        </>
      )}

      {(error || tooLong) && (
        <p
          role="alert"
          className={styles.error}>
          {tooLong ? t("calendar:eventTitleCannotExceedCharacters", {
            value1: String(titleLimit)
          }) : t("calendar:saveFailedTryAgain")}
        </p>
      )}

      {discard ? (
        <DiscardChanges
          leave={leave}
          cancel={cancel} />
      ) : (
        <footer>
          {!deleting && (
            <span>
              {markdown.images.busy ? t("calendar:savingImage") : t("calendar:sToSave", {
                value1: (window.deskHub.mac ? "⌘" : "Ctrl")
              })}
            </span>
          )}

          <button
            type="button"
            className="btn"
            autoFocus={deleting}
            title={t("calendar:cancelEsc")}
            onClick={leave}
            disabled={busy}>
            {t("calendar:cancel")}
          </button>

          <button
            type="submit"
            className={deleting ? "btn danger" : "btn primary"}
            disabled={disabled}>
            {saving ? t("calendar:saving") : (t((deleting) ? "calendar:confirmDeletion" : "calendar:save"))}
          </button>
        </footer>
      )}
    </form>
  );
}
