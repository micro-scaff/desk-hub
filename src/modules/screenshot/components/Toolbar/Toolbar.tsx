import type {
  CSSProperties,
  JSX
} from "react";

import {
  Check,
  Copy,
  Download,
  Eraser,
  Pin,
  Redo2,
  ScanText,
  Stamp,
  Undo2,
  X
} from "lucide-react";

import ToolPicker from "../ToolPicker/ToolPicker";
import type {
  IToolPickerProps,
  TOutput
} from "../../types";
import styles from "./Toolbar.module.css";

interface IToolbarProps extends IToolPickerProps {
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
  tool, setTool, color, setColor, setNotice, floating, position, undo, redo, clear, canExtract, disabled, onWatermark, output
}: IToolbarProps): JSX.Element {
  return (
    <div
      className={styles.toolbar}
      role="toolbar"
      aria-label="标注工具"
      data-floating={floating}
      style={position}>
      <ToolPicker
        tool={tool}
        setTool={setTool}
        color={color}
        setNotice={setNotice}
        setColor={setColor} />

      <button
        title="添加水印"
        aria-label="添加水印"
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
        <Eraser />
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
        {!floating && "钉在桌面"}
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

      <button
        title="复制图片"
        aria-label="复制图片"
        className={styles.confirm}
        disabled={disabled}
        onClick={() => {
          return void output("copy");
        }}>
        {floating ? <Check /> : (
          <>
            <Copy />
            复制图片
          </>
        )}
      </button>
    </div>
  );
}
