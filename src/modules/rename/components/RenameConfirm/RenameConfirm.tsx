import type {
  JSX
} from "react";

import {
  ListChecks
} from "lucide-react";

import t from "@/i18";

import styles from "./RenameConfirm.module.css";

interface IProps {
  undo: boolean;
  changed: number;
  conflicts: number;
  ready: boolean;
  failed: boolean;
  cancel: () => void;
  confirm: () => void;
}

export default function RenameConfirm({
  undo, changed, conflicts, ready, failed, cancel, confirm
}: IProps): JSX.Element {
  const summary = undo ? `将恢复 ${changed} 个文件的原名` : `将重命名 ${changed} 个文件`;

  const error = conflicts ? t("rename:conflictsFoundCancelAndReviewFiles", {
    value1: String(conflicts)
  }) : t("rename:reviewFailedCancelAndTryAgain");

  return (
    <div
      className={styles.review}
      role="group"
      aria-label={t("rename:reviewFilenames")}>
      <ListChecks
        size={20}
        aria-hidden />

      <div role="status">
        <strong>
          {ready ? summary : (failed || conflicts ? error : t("rename:reviewingFiles"))}
        </strong>

        <p>
          {t("rename:reviewTheChangesBelowFilesStayInTheir")}
        </p>
      </div>

      <button
        autoFocus
        type="button"
        className="btn"
        aria-keyshortcuts="Escape"
        title={t("rename:cancelReviewEsc")}
        onClick={cancel}>
        {t("rename:cancel")}
      </button>

      <button
        type="button"
        className="btn primary"
        disabled={!ready}
        onClick={confirm}>
        {t((undo) ? "rename:confirmRestoreOriginalNames" : "rename:confirmRename")}
      </button>
    </div>
  );
}
