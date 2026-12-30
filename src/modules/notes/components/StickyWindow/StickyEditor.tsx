import {
  useRef,
  useState
} from "react";

import {
  Check,
  Pin,
  StickyNote,
  X
} from "lucide-react";

import t from "@/i18";
import MarkdownField from "@/shared/markdown/components/MarkdownField/MarkdownField";
import useMarkdown from "@/shared/markdown/hooks/useMarkdown";
import {
  describeError
} from "@/shared/utils/image";

import type {
  INote
} from "../../types";
import {
  tones
} from "../../utils";
import styles from "./StickyWindow.module.css";

/**
 * 编辑桌面便签并自动保存内容和显示偏好。
 * @param props 当前窗口关联的初始便签。
 * @param props.initial 当前窗口关联的便签记录。
 * @returns 可编辑和预览的便签窗口内容。
 */
export default function StickyEditor(props: {initial: INote}): React.JSX.Element {
  const {
    initial
  } = props;

  const [
    note,
    setNote
  ] = useState(initial);

  const [
    message,
    setMessage
  ] = useState("");

  const [
    pending,
    setPending
  ] = useState(false);

  const latestRef = useRef(initial);

  const api = window.deskHub.notes;

  // 插图完成时可能已经换色或切换置顶，始终在最新便签上合并本次修改。
  async function save(patch: Partial<Pick<INote, "text" | "tone" | "pinned">>): Promise<void> {
    const next = {
      ...latestRef.current,
      ...patch
    };

    latestRef.current = next;
    setNote(next);
    setPending(true);
    setMessage("");

    try {
      await api.update(next);
    } catch (error) {
      if (latestRef.current === next) {
        setMessage(describeError(error));
      }
    } finally {
      if (latestRef.current === next) {
        setPending(false);
      }
    }
  }

  const markdown = useMarkdown(initial.text, Boolean(initial.text.trim()), false, text => {
    void save({
      text
    });
  });

  const uploading = markdown.images.busy;

  const pinLabel = t((note.pinned) ? "notes:unpin" : "notes:pin");

  return (
    <div
      className={styles.sheet}
      style={{
        background: tones[note.tone].color
      }}>
      <header className={styles.header}>
        <StickyNote
          size={15}
          aria-hidden />

        <strong>
          {t("notes:stickyNote")}
        </strong>

        <button
          aria-label={pinLabel}
          title={pinLabel}
          aria-pressed={note.pinned}
          onClick={() => {
            void save({
              pinned: !note.pinned
            });
          }}>
          <Pin
            size={15}
            fill={note.pinned ? "currentColor" : "none"} />
        </button>

        <button
          aria-label={t("notes:closeNote")}
          title={t((message) ? "notes:retrySavingOrDiscardChanges" : "notes:closeNote")}
          disabled={Boolean(message) || pending || uploading}
          onClick={api.close}>
          <X size={17} />
        </button>
      </header>

      <MarkdownField
        {...markdown}
        compact
        label={t("notes:noteContent")}
        placeholder={t("notes:writeDownYourThoughtsWithMarkdown")} />

      <footer className={styles.footer}>
        {message ? (
          <>
            <span
              role="alert"
              title={message}>
              {t("notes:saveFailed")}
              {message}
            </span>

            <button onClick={() => {
              void save({});
            }}>
              {t("notes:retry")}
            </button>

            <button
              disabled={uploading}
              onClick={api.close}>
              {t("notes:discardAndClose")}
            </button>
          </>
        ) : (
          <>
            {tones.map(({
              color, label
            }, index) => {
              return (
                <button
                  key={color}
                  className={styles.tone}
                  title={t(label)}
                  aria-label={t("notes:paperColor", {
                    value1: t(label)
                  })}
                  aria-pressed={note.tone === index}
                  onClick={() => {
                    void save({
                      tone: index
                    });
                  }}>
                  <span style={{
                    background: color
                  }}>
                    {note.tone === index && (
                      <Check
                        size={12}
                        strokeWidth={2.5}
                        aria-hidden />
                    )}
                  </span>
                </button>
              );
            })}

            <span role="status">
              {uploading ? t("notes:insertingImage") : (t((pending) ? "notes:saving" : "notes:saved"))}
            </span>
          </>
        )}
      </footer>
    </div>
  );
}
