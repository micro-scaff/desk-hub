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
