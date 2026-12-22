import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Clipboard,
  FilePlus2,
  ImagePlus,
  Trash2
} from "lucide-react";

import t from "@/i18";

import styles from "./FileArea.module.css";

interface IActionProps {
  action: string;
  isDocument: boolean;
  disabled: boolean;
  full?: boolean;
  browse: () => void;
  paste?: () => void;
  clear?: () => void;
}

export default function FileActions({
  action, isDocument, disabled, full, browse, paste, clear
}: IActionProps): JSX.Element {
  const [
    confirming,
    setConfirming
  ] = useState(false);

  const clearRef = useRef<HTMLButtonElement>(null);

  function cancel(): void {
    setConfirming(false);
    requestAnimationFrame(() => {
      clearRef.current?.focus();
    });
  }

  if (confirming && (disabled || !clear)) {
    setConfirming(false);
  }

  if (confirming && clear) {
    return (
      <div
        key="confirm"
        className={styles.actions}
        role="group"
        aria-label={t("common:clearList")}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setConfirming(false);
          }
        }}
        onKeyDown={event => {
          if (event.key !== "Escape") {
            return;
          }

          event.preventDefault();
          cancel();
        }}>
        <span>
          {t("common:clearTheListSourceFilesWillBeRetained")}
        </span>

        <button
          autoFocus
          type="button"
          className="btn"
          onClick={cancel}>
          {t("common:cancel")}
        </button>

        <button
          type="button"
          className={`btn ${styles.clear}`}
          onClick={clear}>
          {t("common:confirmClear")}
        </button>
      </div>
    );
  }

  return (
    <div className={styles.actions}>
      {full ? (
        <span role="status">
          {t("common:limitReachedRemoveAnImageFirst")}
        </span>
      ) : (
        <button
          type="button"
          className="btn"
          disabled={disabled}
          onClick={browse}>
          {isDocument ? <FilePlus2 aria-hidden /> : <ImagePlus aria-hidden />}
          {action}
        </button>
      )}

      {paste && !full && (
        <button
          type="button"
          className="btn"
          disabled={disabled}
          title={t((window.deskHub.mac) ? "common:pasteImageV" : "common:pasteImageCtrlV")}
          onClick={paste}>
          <Clipboard aria-hidden />
          {t("common:pasteImage")}
        </button>
      )}

      {clear && (
        <button
          type="button"
          ref={clearRef}
          className={`btn ${styles.clear}`}
          disabled={disabled}
          onClick={() => {
            setConfirming(true);
          }}>
          <Trash2 aria-hidden />
          {t("common:clear")}
        </button>
      )}
    </div>
  );
}
