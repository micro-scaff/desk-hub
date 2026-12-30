import {
  useRef,
  useState
} from "react";
import type {
  FormEvent,
  JSX
} from "react";

import {
  CircleDashed,
  PencilLine
} from "lucide-react";

import t from "@/i18";
import useToolDraft from "@/shared/hooks/useToolDraft";
import useMarkdown from "@/shared/markdown/hooks/useMarkdown";

import type {
  ITask
} from "../../types";
import {
  buildTask
} from "../../utils";
import DeadlinePicker from "../DeadlinePicker/DeadlinePicker";
import DescriptionToggle from "./DescriptionToggle";
import TaskActions from "./TaskActions";
import TaskDescription from "./TaskDescription";
import styles from "./TaskForm.module.css";

interface IFormProps {
  item?: ITask;
  preview?: boolean;
  now: number;
  busy: boolean;
  cancel?: () => void;
  save: (item: ITask) => Promise<void>;
}

/**
 * 保留新建或编辑中的待办内容，校验后提交。
 * @param props 原事项、当前时间、预览状态以及保存与取消操作。
 * @returns 待办编辑表单。
 */
export default function TaskForm(props: IFormProps): JSX.Element {
  const {
    item, preview = false, now, busy, cancel, save
  } = props;

  const inputRef = useRef<HTMLInputElement>(null);

  const [
    title,
    setTitle
  ] = useState(item?.title ?? "");

  const [
    due,
    setDue
  ] = useState(item?.due ?? "");

  const [
    expanded,
    setExpanded
  ] = useState(Boolean(item?.description));

  const [
    discard,
    setDiscard
  ] = useState(false);

  const markdown = useMarkdown(item?.description ?? "", preview, busy || discard);

  const dirty = title !== (item?.title ?? "") || due !== (item?.due ?? "") || markdown.text !== (item?.description ?? "");

  useToolDraft("tasks", dirty || markdown.images.busy);

  const disabled = markdown.disabled || !title.trim();

  const descriptionId = item ? "task-edit-description" : "task-new-description";

  function leave(): void {
    if (!item) {
      setExpanded(false);
      inputRef.current?.focus();
    } else if (dirty) {
      setDiscard(!discard);

      if (discard) {
        requestAnimationFrame(() => {
          const target = expanded && !markdown.preview ? markdown.textareaRef : inputRef;

          target.current?.focus();
        });
      }
    } else {
      cancel?.();
    }
  }

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();

    if (disabled) {
      return;
    }

    inputRef.current?.focus();

    await save(buildTask(item, title, due, markdown.text));
  }

  return (
    <form
      className={styles.form}
      aria-label={t((item) ? "tasks:editTask" : "tasks:newTask")}
      onSubmit={submit}
      onKeyDown={event => {
        if (event.defaultPrevented || event.nativeEvent.isComposing || busy || markdown.images.busy) {
          return;
        }

        if (event.key === "Escape") {
          event.preventDefault();
          leave();
        } else if (expanded && (event.metaKey || event.ctrlKey) && event.code === "KeyS") {
          event.preventDefault();

          if (title.trim()) {
            event.currentTarget.requestSubmit();
          } else {
            inputRef.current?.focus();
          }
        }
      }}>
      <div className={styles.controls}>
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
            autoFocus={Boolean(item) && !preview}
            required
            aria-label={t("tasks:taskContent")}
            readOnly={markdown.disabled}
            placeholder={t("tasks:addATask")}
            maxLength={240}
            value={title}
            onChange={event => {
              setTitle(event.target.value);
            }} />
        </label>

        <DescriptionToggle
          id={descriptionId}
          markdown={markdown}
          expanded={expanded}
          setExpanded={setExpanded} />

        <DeadlinePicker
          value={due}
          now={now}
          disabled={markdown.disabled}
          onOpen={() => {
            setExpanded(false);
          }}
          change={(value, focus) => {
            setDue(value);

            if (focus) {
              inputRef.current?.focus();
            }
          }} />

        <TaskActions
          disabled={disabled}
          locked={markdown.disabled}
          discard={discard}
          leave={leave}
          cancel={cancel} />
      </div>

      {expanded && (
        <TaskDescription
          id={descriptionId}
          markdown={markdown} />
      )}
    </form>
  );
}
