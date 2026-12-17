import type {
  JSX
} from "react";

import {
  CircleAlert,
  CircleCheck,
  Files,
  PencilLine,
  RefreshCw,
  Undo2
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

  const disabled = busy || Boolean(error) || !changed || Boolean(conflicts);

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1>批量重命名</h1>

        <button
          className={batch ? "btn" : "btn primary"}
          disabled={busy}
          onClick={() => {
            void run("pick");
          }}>
          <Files aria-hidden />
          {batch ? "重新选择" : "选择文件"}
        </button>

        {batch && (
          <>
            <button
              className="btn"
              disabled={busy || !batch.canUndo}
              onClick={() => {
                void run("undo");
              }}>
              <Undo2 aria-hidden />
              撤销上次
            </button>

            <button
              className="btn primary"
              disabled={disabled}
              onClick={() => {
                void run("apply");
              }}>
              <PencilLine aria-hidden />
              执行重命名
            </button>
          </>
        )}
      </header>

      <p className={styles.hint}>
        {batch?.canUndo
          ? "可撤销最近一次重命名。重新选择文件后，将无法撤销上一批操作。"
          : "文件按名称排序，保留原目录和扩展名。确认后才会修改文件名。"}
      </p>

      <RenameRules
        rule={rule}
        busy={busy}
        reset={reset}
        update={update} />

      {batch && (
        <div className={styles.line}>
          <h2>文件预览</h2>

          <span role="status">
            {`共 ${batch.items.length} 个文件`}
            {rows && ` · ${changed} 个待修改`}

            {rows && conflicts > 0 && (
              <span className={styles.error}>
                <CircleAlert
                  size={14}
                  aria-hidden />

                {`${conflicts} 个冲突，请调整规则`}
              </span>
            )}

            {!rows && !error && (busy ? " · 正在处理…" : " · 正在预览…")}
          </span>

          <button
            disabled={busy}
            onClick={() => {
              update(rule);
            }}>
            <RefreshCw
              size={14}
              aria-hidden />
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
          <CircleAlert
            size={16}
            aria-hidden />

          {error}
        </p>
      )}

      {message && (
        <p
          role="status"
          className={styles.success}>
          <CircleCheck
            size={16}
            aria-hidden />

          {message}
        </p>
      )}
    </section>
  );
}
