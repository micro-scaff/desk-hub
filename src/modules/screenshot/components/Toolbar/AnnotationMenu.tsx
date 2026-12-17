import type {
  JSX,
  ReactNode
} from "react";

import {
  ChevronDown,
  Ellipsis
} from "lucide-react";

import useEditorMenu from "../../hooks/useEditorMenu";
import styles from "./AnnotationBar.module.css";

interface IProps {
  children: ReactNode;
  color?: string;
  active?: boolean;
  disabled?: boolean;
}

export default function AnnotationMenu({
  children, color, active, disabled
}: IProps): JSX.Element {
  const {
    rootRef, triggerRef, open, setOpen, close
  } = useEditorMenu();

  const title = color ? "标注样式" : "更多标注";

  return (
    <div
      ref={rootRef}
      className={styles.menu}
      data-editor-menu={open}>
      <button
        ref={triggerRef}
        className={color ? styles.style : undefined}
        title={title}
        aria-label={title}
        aria-expanded={open}
        aria-pressed={active}
        disabled={disabled}
        onClick={() => {
          return setOpen(!open);
        }}>
        {color ? (
          <>
            <span style={{
              backgroundColor: color
            }} />
            样式

            <ChevronDown />
          </>
        ) : <Ellipsis />}
      </button>

      {open && (
        <div
          className={color ? styles.properties : styles.more}
          role="group"
          aria-label={title}
          onClick={event => {
            if (!color && event.target instanceof Element && event.target.closest("button")) {
              close();
            }
          }}>
          {children}
        </div>
      )}
    </div>
  );
}
