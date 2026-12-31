import {
  useId,
  useRef,
  useState
} from "react";

import {
  RotateCcw,
  TriangleAlert
} from "lucide-react";

import t from "@/i18";

import settings from "../../Settings.module.css";
import styles from "./Reset.module.css";

/**
 * 展示应用重置范围，并在确认时单独提交是否清空宠物数据。
 * @param props 数据管理操作状态。
 * @param props.disabled 保存设置或迁移数据时禁止重置。
 * @returns 重置入口和确认对话框。
 */
export default function Reset({
  disabled
}: { disabled: boolean }): React.JSX.Element {
  const id = useId();

  const triggerRef = useRef<HTMLButtonElement>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);

  const cancelRef = useRef<HTMLButtonElement>(null);

  const [
    clearPets,
    setClearPets
  ] = useState(false);

  const [
    status,
    setStatus
  ] = useState<"idle" | "pending" | "failed">("idle");

  const pending = status === "pending";

  function open(): void {
    setStatus("idle");
    setClearPets(false);
    dialogRef.current?.showModal();
    cancelRef.current?.focus();
  }

  async function confirm(): Promise<void> {
    if (disabled || pending) {
      return;
    }

    setStatus("pending");

    try {
      await window.deskHub.resetApp(clearPets);
    } catch {
      setStatus("failed");
      requestAnimationFrame(() => {
        cancelRef.current?.focus();
      });
    }
  }

  return (
    <>
      <h2>
        <RotateCcw
          size={18}
          aria-hidden />
        {t("common:resetApp")}
      </h2>

      <div className={settings.group}>
        <div className={settings.row}>
          <span>
            <span>
              {t("common:resetAppSummary")}
            </span>

            <small>
              {t("common:resetAppHint")}
            </small>
          </span>

          <button
            ref={triggerRef}
            type="button"
            className={`btn ${styles.trigger}`}
            disabled={disabled || pending}
            aria-haspopup="dialog"
            onClick={open}>
            {t("common:resetApp")}
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        role="alertdialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        onCancel={event => {
          if (pending) {
            event.preventDefault();
          }
        }}
        onClose={() => {
          triggerRef.current?.focus();
        }}>
        <h3 id={`${id}-title`}>
          <TriangleAlert
            size={21}
            aria-hidden />

          {t("common:confirmResetApp")}
        </h3>

        <div id={`${id}-description`}>
          <p>
            {t("common:resetAppWarning")}
          </p>

          <ul>
            <li>
              {t("common:resetAppData")}
            </li>

            <li>
              {t("common:resetAppRecordings")}
            </li>
          </ul>

          <p>
            {t("common:resetAppExports")}
          </p>
        </div>

        <label className={styles.choice}>
          <input
            type="checkbox"
            checked={clearPets}
            disabled={pending}
            aria-label={t("common:resetAppPets")}
            aria-describedby={`${id}-pets`}
            onChange={event => {
              setClearPets(event.currentTarget.checked);
            }} />

          <span>
            {t("common:resetAppPets")}

            <small id={`${id}-pets`}>
              {t(clearPets ? "common:resetAppDeletePets" : "common:resetAppKeepPets")}
            </small>
          </span>
        </label>

        {status === "failed" && (
          <p role="alert">
            {t("common:resetAppFailed")}
          </p>
        )}

        <div className={styles.actions}>
          <button
            ref={cancelRef}
            type="button"
            className="btn"
            disabled={pending}
            onClick={() => {
              dialogRef.current?.close();
            }}>
            {t("common:cancel")}
          </button>

          <button
            type="button"
            className="btn danger"
            aria-live="polite"
            disabled={disabled || pending}
            onClick={confirm}>
            {t(pending ? "common:resetAppPending" : "common:resetAppConfirm")}
          </button>
        </div>
      </dialog>
    </>
  );
}
