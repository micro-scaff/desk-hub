import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Plus,
  Check
} from "lucide-react";

import type {
  ITask
} from "../../types";
import styles from "./TaskForm.module.css";

interface IFormProps {
  item?: ITask;
  busy: boolean;
  cancel: () => void;
  save: (item: ITask) => Promise<boolean>;
}

export default function TaskForm({
  item, busy, cancel, save
}: IFormProps): JSX.Element {
  const [
    title,
    setTitle
  ] = useState(item?.title ?? "");

  const [
    due,
    setDue
  ] = useState(item?.due ?? "");

  return (
    <form
      className={styles.form}
      onSubmit={async event => {
        event.preventDefault();

        if (!title.trim() || busy) {
          return;
        }

        const ok = await save({
          title: title.trim(),
          due,
          done: item?.done ?? false,
          id: item?.id ?? crypto.randomUUID()
        });

        if (ok) {
          setTitle("");
          setDue("");
          cancel();
        }
      }}>
      <input
        type="text"
        required
        aria-label="待办内容"
        disabled={busy}
        placeholder="添加一项待办…"
        maxLength={240}
        value={title}
        onChange={event => {
          return setTitle(event.target.value);
        }} />

      <input
        type="datetime-local"
        aria-label="截止时间"
        title="截止时间（可选）"
        disabled={busy}
        value={due}
        onChange={event => {
          return setDue(event.target.value);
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
        disabled={busy || !title.trim()}>
        {item ? <Check /> : <Plus />}
        {item ? "保存" : "添加"}
      </button>
    </form>
  );
}
