import {
  useEffect,
  useRef
} from "react";
import {
  createPortal
} from "react-dom";

import t from "@/i18";

import PinPanel from "./PinPanel";
import styles from "./PinManager.module.css";

interface IProps {
  inline: boolean;
  close: () => void;
}

/**
 * 在当前工作区内或独立对话框中展示贴图管理器。
 * @param props 管理器的显示方式和关闭操作。
 * @param props.inline 是否嵌入当前工作区。
 * @param props.close 关闭管理器并返回原页面。
 * @returns 内嵌面板或挂载到页面的模态窗口。
 */
export default function PinManager({
  inline, close
}: IProps): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  if (inline) {
    return (
      <section
        className={styles.panel}
        aria-label={t("screenshot:pinManager")}
        onKeyDown={event => {
          if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) {
            return;
          }

          event.preventDefault();
          close();
        }}>
        <PinPanel close={close} />
      </section>
    );
  }

  return createPortal(<dialog
    ref={ref}
    className={styles.panel}
    aria-label={t("screenshot:pinManager")}
    onClose={close}>
    <PinPanel close={close} />
  </dialog>, document.body);
}
