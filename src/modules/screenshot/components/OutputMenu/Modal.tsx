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

import styles from "./Modal.module.css";

interface IProps {
  title: string;
  close: () => void;
  children: ReactNode;
}

export default function Modal({
  title, close, children
}: IProps): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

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
        <header>
          <h2>
            {title}
          </h2>

          <button
            type="button"
            title="关闭"
            aria-label="关闭"
            onClick={close}>
            <X size={18} />
          </button>
        </header>

        {children}
      </dialog>,
      document.body
  );
}
