import {
  useId,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import i18next from "i18next";
import {
  FileCheck2,
  FileText,
  Trash2,
  Undo2
} from "lucide-react";

import t from "@/i18";

import ResultHint from "../../ResultHint/ResultHint";
import styles from "./TextPanel.module.css";

interface IPanel {
  title: string;
  value: string;
  placeholder: string;
  disabled?: boolean;
  onChange?: (next: string) => void;
  onFiles?: (files: FileList) => void;
  clear?: () => void;
  undo?: () => void;
}

/**
 * 原文和结果使用相同布局，结果只读，但可以选中部分内容复制。
 * @param props 文本面板配置。
 * @param props.title 面板标题。
 * @param props.value 当前文本。
 * @param props.placeholder 内容为空时的提示。
 * @param props.disabled 是否禁用编辑操作。
 * @param props.onChange 输入文本变更回调，省略时只读。
 * @param props.onFiles 接收拖入文件的回调。
 * @param props.clear 清空原文的回调。
 * @param props.undo 撤销上次操作的回调。
 * @returns 原文输入或只读结果面板。
 */
export default function TextPanel({
  title, value, placeholder, disabled, onChange, onFiles, clear, undo
}: IPanel): JSX.Element {
  const id = useId();

  const textRef = useRef<HTMLTextAreaElement>(null);

  const [
    dragging,
    setDragging
  ] = useState(false);

  const Icon = onChange ? FileText : FileCheck2;

  const emptyResult = !onChange && !value;

  return (
    <section
      className={styles.panel}
      data-dragging={dragging}
      onDragOver={event => {
        if (!event.dataTransfer.types.includes("Files")) {
          return;
        }

        event.preventDefault();
        const accept = onFiles && !disabled;

        event.dataTransfer.dropEffect = accept ? "copy" : "none";
        setDragging(Boolean(accept));
      }}
      onDragLeave={event => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setDragging(false);
        }
      }}
      onDrop={event => {
        setDragging(false);

        if (event.dataTransfer.files.length > 0) {
          event.preventDefault();

          if (!disabled) {
            onFiles?.(event.dataTransfer.files);
          }
        }
      }}>
      <div className={styles.top}>
        <Icon
          size={16}
          aria-hidden />

        <h2 id={id}>
          {title}
        </h2>

        <span>
          {t("common:characters", {
            value1: String(value.length.toLocaleString(i18next.language ?? "zh-CN"))
          })}
        </span>

        {undo && (
          <button
            type="button"
            disabled={disabled}
            title={t("common:restoreTheOriginalTextBeforeTheLastClear")}
            onClick={() => {
              undo();
              textRef.current?.focus();
            }}>
            <Undo2
              size={14}
              aria-hidden />

            {t("common:restoreOriginal")}
          </button>
        )}

        {clear && (
          <button
            type="button"
            className={styles.clear}
            disabled={!value || disabled}
            onClick={() => {
              clear();
              textRef.current?.focus();
            }}>
            <Trash2
              size={14}
              aria-hidden />

            {t("common:clear")}
          </button>
        )}
      </div>

      <div className={styles.editor}>
        <textarea
          aria-labelledby={id}
          ref={textRef}
          value={value}
          spellCheck={false}
          autoComplete="off"
          placeholder={emptyResult ? undefined : placeholder}
          aria-describedby={emptyResult ? `${id}-empty` : undefined}
          readOnly={!onChange}
          disabled={disabled}
          onChange={event => {
            onChange?.(event.target.value);
          }} />

        {emptyResult && (
          <ResultHint
            id={`${id}-empty`}
            message={placeholder} />
        )}

        {dragging && (
          <div
            role="status"
            className={styles.drop}>
            {t((value) ? "common:dropToReplaceOriginalTextTheOriginalCan" : "common:dropToImportText")}
          </div>
        )}
      </div>
    </section>
  );
}
