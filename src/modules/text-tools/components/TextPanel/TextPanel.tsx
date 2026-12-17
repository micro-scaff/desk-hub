import {
  useId,
  useRef
} from "react";
import type {
  JSX
} from "react";

import {
  FileCheck2,
  FileText,
  TextSearch,
  Trash2,
  Undo2
} from "lucide-react";

import styles from "./TextPanel.module.css";

interface IPanel {
  title: string;
  value: string;
  placeholder: string;
  disabled?: boolean;
  onChange?: (next: string) => void;
  clear?: () => void;
  undo?: () => void;
}

/** 原文和结果使用相同布局，结果只读，但可以选中部分内容复制。 */
export default function TextPanel({
  title, value, placeholder, disabled, onChange, clear, undo
}: IPanel): JSX.Element {
  const id = useId();

  const textRef = useRef<HTMLTextAreaElement>(null);

  const Icon = onChange ? FileText : FileCheck2;

  const emptyResult = !onChange && !value;

  return (
    <section className={styles.panel}>
      <div className={styles.top}>
        <Icon
          size={16}
          aria-hidden />

        <h2 id={id}>
          {title}
        </h2>

        <span>
          {`${value.length.toLocaleString("zh-CN")} 字`}
        </span>

        {undo && (
          <button
            type="button"
            disabled={disabled}
            title="恢复上一次清空或导入前的原文"
            onClick={() => {
              undo();
              textRef.current?.focus();
            }}>
            <Undo2
              size={14}
              aria-hidden />
            恢复原文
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
            清空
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
          <div
            className={styles.empty}
            id={`${id}-empty`}>
            <TextSearch
              size={28}
              strokeWidth={1.6}
              aria-hidden />

            <p>
              {placeholder}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
