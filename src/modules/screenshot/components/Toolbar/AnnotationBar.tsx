import type {
  JSX
} from "react";

import {
  BrushCleaning,
  Crop,
  Eraser,
  LassoSelect,
  MousePointer2,
  Redo2,
  Stamp,
  Undo2,
  ZoomIn
} from "lucide-react";

import type {
  IToolPickerProps
} from "../../types";
import ToolGroup from "../ToolPicker/ToolGroup";
import groups from "../ToolPicker/toolGroups";
import InkPanel from "../ToolPicker/InkPanel";
import AnnotationMenu from "./AnnotationMenu";
import navigateAnnotationBar from "./navigateAnnotationBar";
import styles from "./AnnotationBar.module.css";

interface IProps extends IToolPickerProps {
  undo?: () => void;
  redo?: () => void;
  clear?: () => void;
  disabled: boolean;
  onWatermark: () => void;
}

export default function AnnotationBar({
  undo, redo, clear, onWatermark, disabled, ...tools
}: IProps): JSX.Element {
  const {
    tool, setTool, kind, ink
  } = tools;

  const watermark = kind === "watermark" ? "编辑水印" : "添加水印";

  return (
    <div
      role="toolbar"
      onKeyDown={navigateAnnotationBar}
      aria-label="标注工具"
      className={styles.bar}>
      <button
        title="选中标注，拖动框选"
        aria-label="选择"
        aria-pressed={tool === "object"}
        onClick={() => {
          return setTool("object");
        }}>
        <MousePointer2 />
        选择
      </button>

      <button
        title="调整截图选区"
        aria-label="裁剪"
        aria-pressed={tool === "select"}
        onClick={() => {
          return setTool("select");
        }}>
        <Crop />
        裁剪
      </button>

      <span />

      {groups.slice(1).map(([
        title,
        items
      ]) => {
        const cover = items[0][0] === "mosaic";

        return (
          <ToolGroup
            key={title}
            docked
            cover={cover ? tools : undefined}
            title={cover ? "遮挡工具" : title}
            items={items.filter(([
              id
            ]) => {
              return id !== "eraser";
            })}
            tool={tool}
            setTool={setTool} />
        );
      })}

      <button
        aria-pressed={tool === "eraser"}
        title="橡皮擦"
        aria-label="橡皮擦"
        onClick={() => {
          return setTool("eraser");
        }}>
        <Eraser />
      </button>

      <AnnotationMenu active={tool === "lasso" || tool === "lens"}>
        <button
          aria-pressed={tool === "lasso"}
          onClick={() => {
            return setTool("lasso");
          }}>
          <LassoSelect />
          套索选中
        </button>

        <button
          title="拖动画出放大镜，选中后拖动圆心取样"
          aria-pressed={tool === "lens"}
          onClick={() => {
            return setTool("lens");
          }}>
          <ZoomIn />
          放大镜
        </button>

        <button
          aria-haspopup="dialog"
          disabled={disabled}
          onClick={onWatermark}>
          <Stamp />
          {watermark}
        </button>

        <button
          title="清空全部标注，保留原图和选区（可撤销）"
          disabled={disabled || !clear}
          onClick={clear}>
          <BrushCleaning />
          清空标注
        </button>
      </AnnotationMenu>

      <span />

      <AnnotationMenu
        color={ink.color}
        disabled={tool === "select" || typeof tool === "object"}>
        <InkPanel
          {...tools}
          popup />
      </AnnotationMenu>

      <button
        className={styles.undo}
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
    </div>
  );
}
