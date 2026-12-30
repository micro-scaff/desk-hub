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

/**
 * 提供文件选择、剪贴板粘贴和清空确认操作。
 * @param props 文件操作配置。
 * @param props.action 选择文件按钮的文案。
 * @param props.isDocument 是否使用文档类型图标。
 * @param props.disabled 是否禁用操作。
 * @param props.full 文件数量是否已达上限。
 * @param props.browse 打开文件选择器的回调。
 * @param props.paste 可选的粘贴操作。
 * @param props.clear 确认后清空列表的回调。
 * @returns 文件操作按钮或清空确认区。
 */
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
