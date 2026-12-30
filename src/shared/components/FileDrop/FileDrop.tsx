import {
  useId
} from "react";
import type {
  JSX
} from "react";

import {
  Clipboard,
  FolderOpen
} from "lucide-react";

import t from "@/i18";

import FileArtwork from "./FileArtwork";
import styles from "./FileDrop.module.css";

interface IDropProps {
  documentType?: string;
  title: string;
  hint: string;
  disabled: boolean;
  primary?: boolean;
  browse: () => void;
  paste?: () => void;
}

/**
 * 在导入区展示文件要求与选择操作。
 * @param props 提示内容、文件类型和选择回调。
 * @returns 文件导入提示和操作按钮。
 */
export default function FileDrop(props: IDropProps): JSX.Element {
  const {
    title, hint, disabled, primary, documentType, browse, paste
  } = props;

  const hintId = useId();

  const {
    mac
  } = window.deskHub;

  const shortcut = mac ? "⌘ V" : "Ctrl V";

  const kind = documentType ? "document" : "image";

  return (
    <div
      className={styles.zone}
      data-primary={Boolean(primary)}>
      <div className={styles.content}>
        <FileArtwork kind={kind} />

        <h2>
          {title}
        </h2>

        <p id={hintId}>
          {hint}
        </p>

        <div className={styles.actions}>
          <button
            type="button"
            className={`btn ${styles.browse} ${primary ? "primary" : styles.secondary}`}
            aria-describedby={hintId}
            disabled={disabled}
            onClick={browse}>
            <FolderOpen aria-hidden />

            {documentType ? t("common:select2", {
              value1: String(documentType)
            }) : t("common:openImage")}
          </button>

          {paste && (
            <button
              type="button"
              className={`btn ${styles.paste}`}
              aria-keyshortcuts={mac ? "Meta+V" : "Control+V"}
              title={t("common:pasteImage2", {
                value1: shortcut
              })}
              disabled={disabled}
              onClick={paste}>
              <Clipboard aria-hidden />
              {t("common:pasteImage")}

              <kbd aria-hidden>
                {shortcut}
              </kbd>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
