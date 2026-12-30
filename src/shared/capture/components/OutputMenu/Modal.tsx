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

/**
 * 在输出菜单中以内嵌区域或模态对话框承载操作内容。
 * @param props 容器配置。
 * @param props.inline 是否嵌入现有面板。
 * @param props.title 面板标题。
 * @param props.close 请求关闭的回调。
 * @param props.children 当前操作的内容。
 * @returns 带标题和关闭按钮的内容容器。
 */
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
