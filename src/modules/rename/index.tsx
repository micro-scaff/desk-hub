import * as React from "react";

import {
  CircleAlert,
  CircleCheck,
  Files,
  PencilLine,
  RefreshCw,
  Undo2
} from "lucide-react";

import t from "@/i18";

import {
  RenameConfirm,
  RenameRules,
  RenamePreview
} from "./components";
import {
  useRename
} from "./hooks";
import styles from "./page.module.css";

export default function Rename({
  active
}: { active: boolean }): React.JSX.Element {
  const {
    batch, preview, reviewing, rule, busy, error, message, update, reset, run, review
  } = useRename(active);

  const refreshRef = React.useRef<HTMLButtonElement>(null);

  const rows = preview?.rows;

  const conflicts = rows?.filter(row => {
    return Boolean(row.issue);
  }).length ?? 0;

  const changed = rows?.filter((row, index) => {
    return row.next !== batch?.items[index].name;
  }).length ?? 0;

  const locked = busy || Boolean(reviewing);

  function cancel(): void {
    review();
    requestAnimationFrame(() => {
      refreshRef.current?.focus();
    });
  }

  return (
    <section
      tabIndex={reviewing ? -1 : undefined}
      className={styles.page}
      onKeyDown={event => {
        if (!reviewing || event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) {
          return;
        }

        event.preventDefault();
        cancel();
      }}>
      <header className={styles.header}>
        <h1>
          {t("rename:batchRename")}
        </h1>

        <button
          className={batch ? "btn" : "btn primary"}
          disabled={locked}
          onClick={() => {
            void run("pick");
          }}>
          <Files aria-hidden />
          {t((batch) ? "rename:selectAgain" : "rename:selectFiles")}
        </button>

        {batch && (
          <>
            <button
              className="btn"
              disabled={locked || !batch.canUndo}
              onClick={() => {
                review("undo");
              }}>
              <Undo2 aria-hidden />
              {t("rename:undoLastRename")}
            </button>

            <button
              className="btn primary"
              disabled={locked || Boolean(error) || !changed || Boolean(conflicts)}
              onClick={() => {
                review("apply");
              }}>
              <PencilLine aria-hidden />
              {t("rename:renameFiles")}
            </button>
          </>
        )}
      </header>

      <p className={styles.hint}>
        {t((batch?.canUndo) ? "rename:theLastRenameCanBeUndoneSelectingFiles" : "rename:filesAreSortedByNameAndRetainTheir")}
      </p>

      <RenameRules
        rule={rule}
        busy={busy}
        reset={reset}
        update={update} />

      {reviewing ? (
        <RenameConfirm
          undo={reviewing === "undo"}
          changed={changed}
          conflicts={conflicts}
          ready={Boolean(preview?.ticket)}
          failed={Boolean(error || (preview && !preview.ticket))}
          cancel={cancel}
          confirm={() => {
            void run("commit");
          }} />
      ) : (batch && (
        <div className={styles.line}>
          <h2>
            {t("rename:filePreview")}
          </h2>

          <span role="status">
            {t("rename:filesTotal", {
              value1: String(batch.items.length)
            })}

            {rows && ` · ${changed} 个待修改`}

            {rows && conflicts > 0 && (
              <span className={styles.error}>
                <CircleAlert
                  size={14}
                  aria-hidden />

                {t("rename:conflictsAdjustNamingRules", {
                  value1: String(conflicts)
                })}
              </span>
            )}

            {!rows && !error && (t((busy) ? "rename:processing" : "rename:previewing"))}
          </span>

          <button
            ref={refreshRef}
            disabled={busy}
            onClick={() => {
              update(rule);
            }}>
            <RefreshCw
              size={14}
              aria-hidden />

            {t("rename:refreshPreview")}
          </button>
        </div>
      ))}

      <RenamePreview
        key={reviewing ?? "preview"}
        reviewing={reviewing}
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
