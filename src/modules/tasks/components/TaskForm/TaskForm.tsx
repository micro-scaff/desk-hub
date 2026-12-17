import {
  useRef,
  useState
} from "react";
import type {
  FormEvent,
  JSX
} from "react";

import {
  Check,
  CircleDashed,
  PencilLine,
  Plus
} from "lucide-react";

import type {
  ITask
} from "../../types";
import DeadlinePicker from "../DeadlinePicker/DeadlinePicker";
import styles from "./TaskForm.module.css";

interface IFormProps {
  item?: ITask;
  now: number;
  busy: boolean;
  cancel?: () => void;
  save: (item: ITask) => Promise<boolean>;
}

export default function TaskForm({
  item, now, busy, cancel, save
}: IFormProps): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);

  const [
    title,
    setTitle
  ] = useState(item?.title ?? "");

  const [
    due,
    setDue
  ] = useState(item?.due ?? "");

  const disabled = busy || !title.trim();

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();

    if (disabled) {
      return;
    }

    inputRef.current?.focus();

    const ok = await save({
      title: title.trim(),
      due,
      done: item?.done ?? false,
      id: item?.id ?? crypto.randomUUID()
    });

    if (ok && !item) {
      setTitle("");
      setDue("");
    }
  }

  return (
    <form
      className={styles.form}
      aria-label={item ? "编辑待办" : "新建待办"}
      onSubmit={submit}
      onKeyDown={event => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing && !busy) {
          cancel?.();
        }
      }}>
      <label className={styles.field}>
        {item ? (
          <PencilLine
            size={19}
            aria-hidden />
        ) : (
          <CircleDashed
            size={20}
            aria-hidden />
        )}

        <input
          type="text"
          id={item ? "task-edit-title" : "task-new-title"}
          ref={inputRef}
          autoFocus={Boolean(item)}
          required
          aria-label="待办内容"
          readOnly={busy}
          placeholder="添加一项待办…"
          maxLength={240}
          value={title}
          onChange={event => {
            setTitle(event.target.value);
          }} />
      </label>

      <DeadlinePicker
        value={due}
        now={now}
        disabled={busy}
        change={(value, focus) => {
          setDue(value);

          if (focus) {
            inputRef.current?.focus();
          }
        }} />

      {item && (
        <button
          className="btn"
          type="button"
          disabled={busy}
          onClick={cancel}>
          取消
        </button>
      )}

      <button
        className="btn primary"
        type="submit"
        disabled={disabled}>
        {item ? <Check aria-hidden /> : <Plus aria-hidden />}
        {item ? "保存" : "添加"}
      </button>
    </form>
  );
}
