/**
 * 提供截图的保存、复制、贴图和关闭按钮。
 */
import {
  use
} from "react";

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
import formatShortcut from "@/shared/utils/formatShortcut";

import SelectionKeysContext from "../../SelectionKeysContext";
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

/**
 * 展示截图输出和关闭操作。
 * @param props 可执行操作、禁用状态和菜单回调。
 * @returns 当前编辑模式下的输出按钮。
 */
export default function OutputActions(props: IProps): React.JSX.Element {
  const {
    overlay, disabled, canExtract, output, read, editStyle, confirmDraft
  } = props;

  const keys = use(SelectionKeysContext);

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
        title={t("common:pinToDesktop")}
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
        title={t("common:quickSave")}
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
        title={t("common:saveImage")}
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
          title={`${t("common:cancelCapture")} (${formatShortcut(keys.cancel, window.deskHub.mac)})`}
          aria-label={t("common:cancelCapture")}
          disabled={disabled}
          onClick={() => {
            void output("backup");
          }}>
          <X />
        </button>
      )}

      <button
        className={styles.copy}
        aria-label={t("common:copyImage")}
        title={t("common:copyImage")}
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
