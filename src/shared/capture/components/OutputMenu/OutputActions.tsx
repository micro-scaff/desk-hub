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
          title="提取文字"
          aria-label="提取文字"
          disabled={disabled}
          onClick={() => {
            void output("extract");
          }}>
          <ScanText />
          <span>提取文字</span>
        </button>
      )}

      <button
        title="识别二维码 / 条形码"
        aria-label="识别二维码 / 条形码"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={read}>
        <ScanBarcode />
        <span>识码</span>
      </button>

      <button
        aria-label="钉在桌面"
        title={`钉在桌面 (${command}P 或 F3)`}
        aria-keyshortcuts="Meta+P Control+P F3"
        disabled={disabled}
        onClick={() => {
          void output("pin");
        }}>
        <Pin />
        <span>贴图</span>
      </button>

      <span className={styles.divider} />

      <button
        title="导出样式"
        aria-label="导出样式"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={editStyle}>
        <Frame />
        <span>导出样式</span>
      </button>

      <button
        title="保留可编辑副本"
        aria-label="保留可编辑副本"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={confirmDraft}>
        <Layers />
        <span>副本</span>
      </button>

      <button
        title={window.deskHub.mac ? "快速保存 (⌘ ⇧ S)" : "快速保存 (Ctrl + Shift + S)"}
        aria-label="快速保存"
        disabled={disabled}
        onClick={() => {
          void output("quick");
        }}>
        <FolderDown />
        <span>快速保存</span>
      </button>

      <button
        className={styles.save}
        aria-label="保存图片"
        title={`保存图片 (${command}S)`}
        disabled={disabled}
        onClick={() => {
          void output("save");
        }}>
        <Download />
        <span>保存</span>
      </button>

      {overlay && (
        <button
          title="取消截图 (Esc)"
          aria-label="取消截图"
          onClick={window.deskHub.capture.cancel}>
          <X />
        </button>
      )}

      <button
        className={styles.copy}
        aria-label="复制图片"
        title={`复制图片 (${command}C)`}
        disabled={disabled}
        onClick={() => {
          void output("copy");
        }}>
        {overlay ? <Check /> : <Copy />}
        <span>复制图片</span>
      </button>
    </div>
  );
}
