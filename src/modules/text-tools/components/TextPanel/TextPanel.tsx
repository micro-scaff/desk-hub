import type {
  JSX,
  ReactNode
} from "react";

import styles from "./TextPanel.module.css";

interface IPanel {
  title: string;
  value: string;
  placeholder: string;
  extra?: ReactNode;
  disabled?: boolean;
  onChange?: (next: string) => void;
}

/** 原文和结果使用相同布局，结果只读，但可以选中部分内容复制。 */
export default function TextPanel({
  title, value, placeholder, extra, disabled, onChange
}: IPanel): JSX.Element {
  return (
    <section className={styles.panel}>
      <div className={styles.top}>
        <h2>
          {title}
        </h2>

        <span>
          {`${value.length} 字`}
        </span>

        {extra}
      </div>

      <textarea
        aria-label={title}
        value={value}
        spellCheck={false}
        autoComplete="off"
        placeholder={placeholder}
        readOnly={!onChange}
        disabled={disabled}
        onChange={event => {
          return onChange?.(event.target.value);
        }} />
    </section>
  );
}
