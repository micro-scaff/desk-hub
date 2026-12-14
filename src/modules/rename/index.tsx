import type {
  JSX
} from "react";

import {
  Files,
  PencilLine,
  Undo2,
  RefreshCw
} from "lucide-react";

import {
  RenameRules,
  RenamePreview
} from "./components";
import {
  useRename
} from "./hooks";
import styles from "./page.module.css";

export default function Rename({
  active
}: { active: boolean }): JSX.Element {
  const {
    batch, rows, rule, busy, error, message, update, reset, run
  } = useRename(active);

  const conflicts = rows?.filter(row => {
    return row.issue;
  }).length ?? 0;

  const changed = rows?.filter((row, index) => {
    return row.next !== batch?.items[index].name;
  }).length ?? 0;

  const disabled = busy || !changed || Boolean(conflicts);

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1>批量重命名</h1>

        <button
          className="btn"
          disabled={busy}
          onClick={() => {
            return void run("pick");
          }}>
          <Files />
          选择文件
        </button>

        <button
          className="btn"
          disabled={busy || !batch?.canUndo}
          onClick={() => {
            return void run("undo");
          }}>
          <Undo2 />
          撤销上次
        </button>

        <button
          className="btn primary"
          disabled={disabled}
          onClick={() => {
            return void run("apply");
          }}>
          <PencilLine />
          执行重命名
        </button>
      </header>

      <div className={styles.line}>
        <span>先预览再确认。重新选择文件后无法撤销上一批。</span>

        <button
          disabled={busy}
          onClick={reset}>
          重置规则
        </button>
      </div>

      <RenameRules
        rule={rule}
        busy={busy}
        update={update} />

      {batch && (
        <div className={styles.line}>
          <span role="status">
            {rows ? `共 ${batch.items.length} 个文件 · ${changed} 个待修改 · ${conflicts} 个冲突` : "等待预览"}
          </span>

          <button
            disabled={busy}
            onClick={() => {
              return update(rule);
            }}>
            <RefreshCw size={14} />
            刷新预览
          </button>
        </div>
      )}

      <RenamePreview
        batch={batch}
        rows={rows} />

      {error && (
        <p
          role="alert"
          className={styles.error}>
          {error}
        </p>
      )}

      {message && (
        <p role="status">
          {message}
        </p>
      )}
    </section>
  );
}
