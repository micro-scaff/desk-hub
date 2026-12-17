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
  pdf?: boolean;
  title: string;
  hint: string;
  disabled: boolean;
  browse: () => void;
  paste?: () => void;
}

export default function FileDrop({
  title, hint, disabled, pdf, browse, paste
}: IDropProps): JSX.Element {
  const shortcut = window.deskHub.mac ? "⌘ V" : "Ctrl V";

  const kind = pdf ? "pdf" : "image";

  return (
    <div
      className={styles.zone}
      data-kind={kind}>
      <FileArtwork kind={kind} />

      <strong>
        {title}
      </strong>

      <p>
        {hint}
      </p>

      <div className={styles.actions}>
        <button
          type="button"
          className={`btn ${styles.browse}`}
          disabled={disabled}
          onClick={browse}>
          <FolderOpen />
          {pdf ? "选择 PDF" : "打开图片"}
        </button>

        {paste && (
          <button
            type="button"
            className={`btn ${styles.paste}`}
            title={`粘贴图片 (${shortcut})`}
            disabled={disabled}
            onClick={paste}>
            <Clipboard />
            粘贴图片

            <kbd aria-hidden>
              {shortcut}
            </kbd>
          </button>
        )}
      </div>
    </div>
  );
}
