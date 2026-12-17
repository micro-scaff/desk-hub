import {
  useId
} from "react";
import type {
  JSX,
  ReactNode
} from "react";

import {
  ChevronDown
} from "lucide-react";

import useEditorMenu from "../../hooks/useEditorMenu";
import styles from "./ActionMenu.module.css";

interface IProps {
  label: string;
  disabled: boolean;
  caption?: ReactNode;
  children: ReactNode;
  alignLeft?: boolean;
}

/** 各组命令可用 Tab 或方向键浏览，打开对话框前先把焦点还给触发按钮。 */
export default function ActionMenu({
  label, disabled, caption, children, alignLeft
}: IProps): JSX.Element {
  const id = useId();

  const {
    rootRef, triggerRef, open, setOpen, close
  } = useEditorMenu();

  return (
    <div
      className={styles.menu}
      ref={rootRef}
      data-editor-menu={open}
      onKeyDown={event => {
        if (!(event.target instanceof HTMLButtonElement) || !event.currentTarget.contains(event.target)
          || event.nativeEvent.isComposing || event.defaultPrevented) {
          return;
        }

        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
          return;
        }

        event.preventDefault();
        const buttons = [
          ...event.currentTarget.querySelectorAll<HTMLButtonElement>(":scope > [role=group] button:enabled")
        ];

        const index = buttons.indexOf(event.target);

        const next = event.key === "ArrowDown" ? index + 1 : (index <= 0 ? buttons.length : index) - 1;

        setOpen(true);
        requestAnimationFrame(() => {
          buttons[next % buttons.length]?.focus();
        });
      }}>
      <button
        type="button"
        ref={triggerRef}
        className={caption ? styles.trigger : styles.split}
        aria-expanded={open}
        disabled={disabled}
        aria-label={label}
        title={label}
        aria-controls={id}
        onClick={() => {
          setOpen(!open);
        }}>
        {caption}
        <ChevronDown size={14} />
      </button>

      <div
        className={styles.list}
        data-left={alignLeft}
        id={id}
        role="group"
        aria-label={label}
        hidden={!open}
        onClickCapture={event => {
          if (!(event.target instanceof Element) || !event.currentTarget.contains(event.target) || !event.target.closest("button")) {
            return;
          }

          close();
        }}>
        {children}
      </div>
    </div>
  );
}
