import type {
  CSSProperties,
  ReactNode,
  JSX
} from "react";

import {
  Check,
  Copy,
  Download,
  BrushCleaning,
  Pin,
  Redo2,
  ScanText,
  Stamp,
  Undo2,
  X
} from "lucide-react";

import InkPanel from "../ToolPicker/InkPanel";
import ToolPicker from "../ToolPicker/ToolPicker";
import type {
  IToolPickerProps,
  TOutput
} from "../../types";
import styles from "./Toolbar.module.css";

interface IToolbarProps extends IToolPickerProps {
  controls?: ReactNode;
  floating: boolean;
  position?: CSSProperties;
  undo?: () => void;
  redo?: () => void;
  clear?: () => void;
  canExtract: boolean;
  disabled: boolean;
  onWatermark: () => void;
  output: (action: TOutput) => Promise<void>;
}

export default function Toolbar({
  controls,
  floating,
  position,
  undo,
  redo,
  clear,
  canExtract,
  disabled,
  onWatermark,
  output,
  ...tools
}: IToolbarProps): JSX.Element {
  return (
    <div
      className={styles.toolbar}
      role="toolbar"
      aria-label="标注工具"
      data-floating={floating}
      style={position}>
      <ToolPicker {...tools} />

      <button
        title={tools.kind === "watermark" ? "编辑水印" : "添加水印"}
        aria-label={tools.kind === "watermark" ? "编辑水印" : "添加水印"}
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={onWatermark}>
        <Stamp />
        {!floating && <span className={styles.caption}>水印</span>}
      </button>

      <span />

      <button
        title="撤销"
        aria-label="撤销"
        disabled={!undo}
        onClick={undo}>
        <Undo2 />
      </button>

      <button
        title="重做"
        aria-label="重做"
        disabled={!redo}
        onClick={redo}>
        <Redo2 />
      </button>

      <button
        type="button"
        title="清空全部标注，保留原图和选区（可撤销）"
        aria-label="清空标注"
        disabled={disabled || !clear}
        onClick={clear}>
        <BrushCleaning />
        {!floating && <span className={styles.caption}>清空</span>}
      </button>

      <span />

      {canExtract && (
        <button
          title="提取文字"
          aria-label="提取文字"
          disabled={disabled}
          onClick={() => {
            return void output("extract");
          }}>
          <ScanText />
          {!floating && <span className={styles.caption}>提取文字</span>}
        </button>
      )}

      <button
        title={window.deskHub.mac ? "钉在桌面 (⌘ P 或 F3)" : "钉在桌面 (Ctrl + P 或 F3)"}
        aria-label="钉在桌面"
        aria-keyshortcuts="Meta+P Control+P F3"
        disabled={disabled}
        onClick={() => {
          return void output("pin");
        }}>
        <Pin />
        {!floating && <span className={styles.action}>钉在桌面</span>}
      </button>

      <button
        title="保存图片"
        aria-label="保存图片"
        disabled={disabled}
        onClick={() => {
          return void output("save");
        }}>
        <Download />
      </button>

      {floating && (
        <button
          title="取消截图"
          aria-label="取消截图"
          onClick={window.deskHub.capture.cancel}>
          <X />
        </button>
      )}

      {controls}

      <button
        title="复制图片"
        aria-label="复制图片"
        className={styles.confirm}
        disabled={disabled}
        onClick={() => {
          return void output("copy");
        }}>
        {floating ? (
          <Check />
        ) : (
          <>
            <Copy />
            <span className={styles.action}>复制图片</span>
          </>
        )}
      </button>

      <InkPanel {...tools} />
    </div>
  );
}
