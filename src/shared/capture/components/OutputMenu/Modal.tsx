import {
  useEffect,
  useRef
} from "react";
import type {
  ReactNode
} from "react";
import {
  createPortal
} from "react-dom";

import {
  X
} from "lucide-react";

import t from "@/i18";

import styles from "./Modal.module.css";

interface IProps {
  inline?: boolean;
  title: string;
  close: () => void;
  children: ReactNode;
}

export default function Modal({
  inline, title, close, children
}: IProps): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  const header = (
    <header>
      <h2>
        {title}
      </h2>

      <button
        autoFocus={inline}
        type="button"
        title={t("common:close")}
        aria-label={t("common:close")}
        onClick={close}>
        <X size={18} />
      </button>
    </header>
  );

  if (inline) {
    return (
      <section
        className={`${styles.dialog} ${styles.inline}`}
        aria-label={title}
        onKeyDown={event => {
          if (event.key !== "Escape" || event.nativeEvent.isComposing || event.defaultPrevented) {
            return;
          }

          event.preventDefault();
          close();
        }}>
        {header}
        {children}
      </section>
    );
  }

  return createPortal(
      <dialog
        ref={ref}
        aria-label={title}
        className={styles.dialog}
        onContextMenu={event => {
          return event.stopPropagation();
        }}
        onCancel={event => {
          event.preventDefault();
          close();
        }}>
        {header}
        {children}
      </dialog>,
      document.body
  );
}
