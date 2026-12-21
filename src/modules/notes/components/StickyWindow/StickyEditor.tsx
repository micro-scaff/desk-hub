import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Check,
  Pin,
  StickyNote,
  X
} from "lucide-react";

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

const colors = [
  "浅黄",
  "薄荷绿",
  "天蓝",
  "淡紫",
  "浅粉"
];

export default function StickyEditor({
  initial
}: {initial: INote}): JSX.Element {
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

  const pinLabel = note.pinned ? "取消置顶" : "置顶";

  return (
    <div
      className={styles.sheet}
      style={{
        background: tones[note.tone]
      }}>
      <header className={styles.header}>
        <StickyNote
          size={15}
          aria-hidden />

        <strong>便签</strong>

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
          aria-label="关闭便签"
          title={message ? "请重试保存或放弃修改" : "关闭便签"}
          disabled={Boolean(message) || pending || uploading}
          onClick={api.close}>
          <X size={17} />
        </button>
      </header>

      <MarkdownField
        {...markdown}
        compact
        label="便签内容"
        placeholder="记下想法，支持 Markdown…" />

      <footer className={styles.footer}>
        {message ? (
          <>
            <span
              role="alert"
              title={message}>
              保存失败，
              {message}
            </span>

            <button onClick={() => {
              void save({});
            }}>
              重试
            </button>

            <button
              disabled={uploading}
              onClick={api.close}>
              放弃并关闭
            </button>
          </>
        ) : (
          <>
            {tones.map((color, index) => {
              return (
                <button
                  key={color}
                  className={styles.tone}
                  title={colors[index]}
                  aria-label={`纸张颜色 ${colors[index]}`}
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
              {uploading ? "插入图片中…" : (pending ? "保存中…" : "已保存")}
            </span>
          </>
        )}
      </footer>
    </div>
  );
}
