import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Pin,
  Trash2
} from "lucide-react";

import type {
  INote
} from "../../types";
import {
  tones
} from "../../utils";
import styles from "./NoteCard.module.css";

interface ICardProps {
  item: INote;
  keyword: string;
  busy: boolean;
  open: () => void;
  remove: () => void;
}

export default function NoteCard({
  item, keyword, busy, open, remove
}: ICardProps): JSX.Element {
  const [
    confirming,
    setConfirming
  ] = useState(false);

  const triggerRef = useRef<HTMLButtonElement>(null);

  const text = item.text.trim() ? item.text : "空白便签";

  // 长便签只显示几行，搜索时把首个匹配片段带到预览开头。
  const index = keyword ? text.toLowerCase().indexOf(keyword) : 0;

  const start = Math.max(0, index - 14);

  const prefix = (start ? "…" : "") + text.slice(start, index).replaceAll(/\s+/g, " ");

  const summary = prefix + text.slice(index, index + 60);

  return (
    <article
      className={styles.card}
      style={{
        background: tones[item.tone]
      }}>
      <button
        className={styles.paper}
        title="在桌面打开并编辑"
        aria-label={`在桌面打开便签：${summary}`}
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
                aria-label="已置顶"
                role="img" />
            )}

            <time title="上次修改时间">
              {new Date(item.modified).toLocaleString("zh-CN", {
                dateStyle: "short",
                timeStyle: "short"
              })}
            </time>
          </>
        )}

        <button
          ref={triggerRef}
          disabled={busy}
          title={confirming ? "取消删除 (Esc)" : "删除便签"}
          aria-label={confirming ? "取消删除" : `删除便签：${summary}`}
          onClick={() => {
            setConfirming(!confirming);
          }}>
          {confirming ? "取消" : (
            <Trash2
              size={16}
              aria-hidden />
          )}
        </button>

        {confirming && (
          <>
            <button
              className={styles.confirm}
              aria-label={`确认删除便签：${summary}`}
              disabled={busy}
              onClick={remove}>
              确认删除
            </button>

            <span role="status">删除后无法恢复</span>
          </>
        )}
      </footer>
    </article>
  );
}
