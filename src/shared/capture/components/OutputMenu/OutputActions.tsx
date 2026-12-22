import {
  Check,
  Copy,
  Download,
  FolderDown,
  Frame,
  Layers,
  Pin,
  ScanBarcode,
  ScanText,
  X
} from "lucide-react";

import t from "@/i18";

import type {
  TOutput
} from "../../types";
import styles from "./OutputActions.module.css";

interface IProps {
  overlay: boolean;
  disabled: boolean;
  canExtract: boolean;
  output: (action: TOutput) => Promise<void>;
  read: () => void;
  editStyle: () => void;
  confirmDraft: () => void;
}

export default function OutputActions({
  overlay,
  disabled,
  canExtract,
  output,
  read,
  editStyle,
  confirmDraft
}: IProps): React.JSX.Element {
  const command = window.deskHub.mac ? "⌘ " : "Ctrl + ";

  return (
    <div
      className={styles.actions}
      data-overlay={overlay}>
      {canExtract && (
        <button
          title={t("common:extractText")}
          aria-label={t("common:extractText")}
          disabled={disabled}
          onClick={() => {
            void output("extract");
          }}>
          <ScanText />

          <span>
            {t("common:extractText")}
          </span>
        </button>
      )}

      <button
        title={t("common:scanQRCodeBarcode")}
        aria-label={t("common:scanQRCodeBarcode")}
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={read}>
        <ScanBarcode />

        <span>
          {t("common:scanCode")}
        </span>
      </button>

      <button
        aria-label={t("common:pinToDesktop")}
        title={t("common:pinToDesktopPOrF3", {
          value1: command
        })}
        aria-keyshortcuts="Meta+P Control+P F3"
        disabled={disabled}
        onClick={() => {
          void output("pin");
        }}>
        <Pin />

        <span>
          {t("common:pin")}
        </span>
      </button>

      <span className={styles.divider} />

      <button
        title={t("common:exportStyle")}
        aria-label={t("common:exportStyle")}
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={editStyle}>
        <Frame />

        <span>
          {t("common:exportStyle")}
        </span>
      </button>

      <button
        title={t("common:keepEditableCopy")}
        aria-label={t("common:keepEditableCopy")}
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={confirmDraft}>
        <Layers />

        <span>
          {t("common:copy")}
        </span>
      </button>

      <button
        title={t((window.deskHub.mac) ? "common:quickSaveS" : "common:quickSaveCtrlShiftS")}
        aria-label={t("common:quickSave")}
        disabled={disabled}
        onClick={() => {
          void output("quick");
        }}>
        <FolderDown />

        <span>
          {t("common:quickSave")}
        </span>
      </button>

      <button
        className={styles.save}
        aria-label={t("common:saveImage")}
        title={t("common:saveImageS", {
          value1: command
        })}
        disabled={disabled}
        onClick={() => {
          void output("save");
        }}>
        <Download />

        <span>
          {t("common:save")}
        </span>
      </button>

      {overlay && (
        <button
          title={t("common:cancelCaptureEsc")}
          aria-label={t("common:cancelCapture")}
          onClick={window.deskHub.capture.cancel}>
          <X />
        </button>
      )}

      <button
        className={styles.copy}
        aria-label={t("common:copyImage")}
        title={t("common:copyImageC", {
          value1: command
        })}
        disabled={disabled}
        onClick={() => {
          void output("copy");
        }}>
        {overlay ? <Check /> : <Copy />}

        <span>
          {t("common:copyImage")}
        </span>
      </button>
    </div>
  );
}
