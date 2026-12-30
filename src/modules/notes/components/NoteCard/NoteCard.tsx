import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import i18next from "i18next";
import {
  Pin,
  Trash2
} from "lucide-react";

import t from "@/i18";

import type {
  INote
} from "../../types";
import {
  tones
} from "../../utils";
import styles from "./NoteCard.module.css";

interface ICardProps {
  item: INote;
  text: string;
  keyword: string;
  busy: boolean;
  open: () => void;
  remove: () => void;
}

/**
 * 在便签列表显示匹配搜索词的正文摘要。
 * @param props 便签、摘要、搜索词与打开及删除操作。
 * @returns 带删除确认操作的便签卡片。
 */
export default function NoteCard(props: ICardProps): JSX.Element {
  const {
    item, text, keyword, busy, open, remove
  } = props;

  const [
    confirming,
    setConfirming
  ] = useState(false);

  const triggerRef = useRef<HTMLButtonElement>(null);

  // 长便签只显示几行，搜索时把首个匹配片段带到预览开头。
  const index = keyword ? text.toLowerCase().indexOf(keyword) : 0;

  const start = Math.max(0, index - 14);

  const prefix = (start ? "…" : "") + text.slice(start, index).replaceAll(/\s+/g, " ");

  const summary = prefix + text.slice(index, index + 60);

  return (
    <article
      className={styles.card}
      style={{
        background: tones[item.tone].color
      }}>
      <button
        className={styles.paper}
        title={t("notes:openNoteOnDesktop")}
        aria-label={t("notes:openNoteOnDesktop2", {
          value1: summary
        })}
        disabled={busy}
        onClick={open}>
        <span data-empty={!item.text.trim()}>
          {prefix}

          {keyword && (
            <mark>
              {text.slice(index, index + keyword.length)}
            </mark>
          )}

          {text.slice(index + keyword.length)}
        </span>
      </button>

      <footer
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setConfirming(false);
          }
        }}
        onKeyDown={event => {
          if (!confirming || event.key !== "Escape") {
            return;
          }

          triggerRef.current?.focus();
          setConfirming(false);
        }}>
        {!confirming && (
          <>
            {item.pinned && (
              <Pin
                size={14}
                aria-label={t("notes:pinned")}
                role="img" />
            )}

            <time title={t("notes:lastModified")}>
              {new Date(item.modified).toLocaleString(i18next.language ?? "zh-CN", {
                dateStyle: "short",
                timeStyle: "short"
              })}
            </time>
          </>
        )}

        <button
          ref={triggerRef}
          disabled={busy}
          title={t((confirming) ? "notes:cancelDeletionEsc" : "notes:deleteNote")}
          aria-label={confirming ? t("notes:cancelDeletion") : t("notes:deleteNote2", {
            value1: summary
          })}
          onClick={() => {
            setConfirming(!confirming);
          }}>
          {confirming ? t("notes:cancel") : (
            <Trash2
              size={16}
              aria-hidden />
          )}
        </button>

        {confirming && (
          <>
            <button
              className={styles.confirm}
              aria-label={t("notes:confirmDeleteNote", {
                value1: summary
              })}
              disabled={busy}
              onClick={remove}>
              {t("notes:confirmDeletion")}
            </button>

            <span role="status">
              {t("notes:deletionCannotBeUndone")}
            </span>
          </>
        )}
      </footer>
    </article>
  );
}
