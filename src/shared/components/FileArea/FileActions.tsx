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
        aria-label="清空列表"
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
        <span>清空列表？原文件会保留。</span>

        <button
          autoFocus
          type="button"
          className="btn"
          onClick={cancel}>
          取消
        </button>

        <button
          type="button"
          className={`btn ${styles.clear}`}
          onClick={clear}>
          确认清空
        </button>
      </div>
    );
  }

  return (
    <div className={styles.actions}>
      {full ? (
        <span role="status">已达上限，可先移除图片</span>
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
          title={window.deskHub.mac ? "粘贴图片 (⌘ V)" : "粘贴图片 (Ctrl V)"}
          onClick={paste}>
          <Clipboard aria-hidden />
          粘贴图片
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
          清空
        </button>
      )}
    </div>
  );
}
