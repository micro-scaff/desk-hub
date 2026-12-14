import {
  useEffect,
  useState,
  useRef
} from "react";
import type {
  JSX
} from "react";

import {
  Pin,
  PinOff,
  X
} from "lucide-react";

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

export default function StickyWindow(): JSX.Element {
  const [
    note,
    setNote
  ] = useState<INote>();

  const [
    message,
    setMessage
  ] = useState("");

  const [
    pending,
    setPending
  ] = useState(false);

  const counterRef = useRef(0);

  const api = window.deskHub.notes;

  useEffect(() => {
    api.
        read().
        then(setNote).
        catch(error => {
          return setMessage(describeError(error));
        });
  }, [
    api
  ]);

  function save(next: INote): void {
    const request = ++counterRef.current;

    setNote(next);
    setPending(true);
    setMessage("");
    void api.
        update(next).
        catch(error => {
          if (request === counterRef.current) {
            setMessage(describeError(error));
          }
        }).
        finally(() => {
          if (request === counterRef.current) {
            setPending(false);
          }
        });
  }

  if (!note) {
    return (
      <p role="status">
        {message || "读取中…"}
      </p>
    );
  }

  return (
    <div
      className={styles.sheet}
      style={{
        background: tones[note.tone]
      }}>
      <header>
        <strong>便签</strong>

        <button
          aria-label={note.pinned ? "取消置顶" : "置顶"}
          title={note.pinned ? "取消置顶" : "置顶"}
          onClick={() => {
            return save({
              ...note,
              pinned: !note.pinned
            });
          }}>
          {note.pinned ? <Pin size={16} /> : <PinOff size={16} />}
        </button>

        <button
          aria-label="关闭便签"
          disabled={pending}
          onClick={api.close}>
          <X size={18} />
        </button>
      </header>

      <textarea
        autoFocus
        placeholder="记下想法或重要事项…"
        aria-label="便签内容"
        value={note.text}
        onChange={event => {
          return save({
            ...note,
            text: event.target.value
          });
        }} />

      {message && (
        <p role="alert">
          {message}

          <button
            onClick={() => {
              return save(note);
            }}>
            重试
          </button>
        </p>
      )}

      <footer>
        {tones.map((color, index) => {
          return (
            <button
              key={color}
              aria-label={`纸张颜色 ${index + 1}`}
              aria-pressed={note.tone === index}
              style={{
                background: color
              }}
              onClick={() => {
                return save({
                  ...note,
                  tone: index
                });
              }} />
          );
        })}

        <span>
          {message ? "保存失败" : (pending ? "保存中…" : "已保存")}
        </span>
      </footer>
    </div>
  );
}
