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

export default function FileDrop({
  title, hint, disabled, primary, documentType, browse, paste
}: IDropProps): JSX.Element {
  const hintId = useId();

  const {
    mac
  } = window.deskHub;

  const shortcut = mac ? "⌘ V" : "Ctrl V";

  const kind = documentType ? "pdf" : "image";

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
            {documentType ? `选择 ${documentType}` : "打开图片"}
          </button>

          {paste && (
            <button
              type="button"
              className={`btn ${styles.paste}`}
              aria-keyshortcuts={mac ? "Meta+V" : "Control+V"}
              title={`粘贴图片 (${shortcut})`}
              disabled={disabled}
              onClick={paste}>
              <Clipboard aria-hidden />
              粘贴图片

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
