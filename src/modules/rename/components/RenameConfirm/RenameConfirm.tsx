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

/**
 * 在批量重命名或撤销前展示核对结果。
 * @param props 操作类型、冲突统计与确认操作。
 * @param props.undo 是否正在恢复原文件名。
 * @param props.changed 名称会变化的文件数。
 * @param props.conflicts 存在问题的预览行数。
 * @param props.ready 是否已取得有效提交凭据。
 * @param props.failed 核对请求是否失败。
 * @param props.cancel 放弃本次核对。
 * @param props.confirm 提交已核对的名称。
 * @returns 带核对状态和确认按钮的操作栏。
 */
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
