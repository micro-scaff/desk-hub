import type {
  JSX
} from "react";

import {
  ListChecks
} from "lucide-react";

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

  const error = conflicts ? `发现 ${conflicts} 个冲突，请取消后检查文件` : "核对失败，请取消后重试";

  return (
    <div
      className={styles.review}
      role="group"
      aria-label="核对文件名">
      <ListChecks
        size={20}
        aria-hidden />

      <div role="status">
        <strong>
          {ready ? summary : (failed || conflicts ? error : "正在核对文件…")}
        </strong>

        <p>请核对下方变更。文件保留在原目录，不会覆盖同名文件。</p>
      </div>

      <button
        autoFocus
        type="button"
        className="btn"
        aria-keyshortcuts="Escape"
        title="取消核对 (Esc)"
        onClick={cancel}>
        取消
      </button>

      <button
        type="button"
        className="btn primary"
        disabled={!ready}
        onClick={confirm}>
        {undo ? "确认恢复原名" : "确认重命名"}
      </button>
    </div>
  );
}
