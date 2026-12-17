import type {
  CSSProperties,
  ReactNode,
  JSX
} from "react";

import {
  BrushCleaning,
  Redo2,
  Stamp,
  Undo2
} from "lucide-react";

import InkPanel from "../ToolPicker/InkPanel";
import ToolPicker from "../ToolPicker/ToolPicker";
import type {
  IToolPickerProps
} from "../../types";
import navigateAnnotationBar from "./navigateAnnotationBar";
import styles from "./Toolbar.module.css";

interface IToolbarProps extends IToolPickerProps {
  actions?: ReactNode;
  position?: CSSProperties;
  showLens?: boolean;
  undo?: () => void;
  redo?: () => void;
  clear?: () => void;
  disabled: boolean;
  onWatermark: () => void;
}

export default function Toolbar({
  actions,
  position,
  showLens = true,
  undo,
  redo,
  clear,
  disabled,
  onWatermark,
  ...tools
}: IToolbarProps): JSX.Element {
  const watermark = tools.kind === "watermark" ? "编辑水印" : "添加水印";

  const floating = Boolean(position);

  return (
    <div
      className={styles.toolbar}
      data-floating={floating}
      style={position}>
      <div
        className={styles.row}
        role="toolbar"
        aria-label="标注工具"
        onKeyDown={navigateAnnotationBar}>
        <ToolPicker
          {...tools}
          showLens={showLens}
          floating={floating} />

        <button
          title={watermark}
          aria-label={watermark}
          aria-haspopup="dialog"
          disabled={disabled}
          onClick={onWatermark}>
          <Stamp />
        </button>

        <div
          className={styles.history}
          role="group"
          aria-label="编辑记录">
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
            title="清空全部标注，保留原图和选区（可撤销）"
            aria-label="清空标注"
            disabled={disabled || !clear}
            onClick={clear}>
            <BrushCleaning />
          </button>
        </div>

        {actions}
      </div>

      <InkPanel
        {...tools}
        floating={floating} />
    </div>
  );
}
