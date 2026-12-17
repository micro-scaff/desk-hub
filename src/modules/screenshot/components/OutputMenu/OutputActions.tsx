import {
  Copy,
  Download,
  Pin,
  ScanBarcode,
  ScanText
} from "lucide-react";

import type {
  TOutput
} from "../../types";
import ExportCommands from "./ExportCommands";
import ActionMenu from "../Editor/ActionMenu";
import styles from "./OutputActions.module.css";

interface IProps {
  disabled: boolean;
  canExtract: boolean;
  output: (action: TOutput) => Promise<void>;
  read: () => void;
  editStyle: () => void;
  confirmDraft: () => void;
}

export default function OutputActions({
  disabled,
  canExtract,
  output,
  read,
  editStyle,
  confirmDraft
}: IProps): React.JSX.Element {
  const command = window.deskHub.mac ? "⌘ " : "Ctrl + ";

  return (
    <div className={styles.actions}>
      <ActionMenu
        label="识别"
        disabled={disabled}
        caption={(
          <>
            <ScanText size={17} />
            识别
          </>
        )}>
        {canExtract && (
          <button
            onClick={() => {
              void output("extract");
            }}>
            <ScanText />
            提取文字
          </button>
        )}

        <button onClick={read}>
          <ScanBarcode />
          识别二维码 / 条形码
        </button>
      </ActionMenu>

      <button
        className={styles.pin}
        aria-label="钉在桌面"
        title={`钉在桌面 (${command}P 或 F3)`}
        aria-keyshortcuts="Meta+P Control+P F3"
        disabled={disabled}
        onClick={() => {
          void output("pin");
        }}>
        <Pin size={16} />
        贴图
      </button>

      <div className={styles.save}>
        <button
          className="btn"
          aria-label="保存图片"
          title={`保存图片 (${command}S)`}
          disabled={disabled}
          onClick={() => {
            void output("save");
          }}>
          <Download />
          保存
        </button>

        <ActionMenu
          label="更多保存与输出选项"
          disabled={disabled}>
          <ExportCommands
            run={output}
            editStyle={editStyle}
            confirmDraft={confirmDraft} />
        </ActionMenu>
      </div>

      <button
        className="btn primary"
        title={`复制图片 (${command}C)`}
        disabled={disabled}
        onClick={() => {
          void output("copy");
        }}>
        <Copy />
        复制图片
      </button>
    </div>
  );
}
