import {
  useLayoutEffect,
  useRef
} from "react";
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

import t from "@/i18";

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
  onHeight?: (height: number) => void;
  showLens?: boolean;
  undo?: () => void;
  redo?: () => void;
  clear?: () => void;
  disabled: boolean;
  onWatermark: () => void;
}

/**
 * 组合标注工具、属性编辑和历史操作，并向浮层反馈实际高度。
 * @param props 工具栏状态与操作。
 * @param props.actions 附加操作区。
 * @param props.position 浮动工具栏的定位样式。
 * @param props.onHeight 高度变化时的通知回调。
 * @param props.showLens 是否显示放大镜。
 * @param props.undo 撤销最近编辑的回调。
 * @param props.redo 恢复已撤销编辑的回调。
 * @param props.clear 清除标注的回调。
 * @param props.disabled 是否禁用工具栏操作。
 * @param props.onWatermark 打开水印编辑器的回调。
 * @returns 标注编辑工具栏。
 */
export default function Toolbar({
  actions,
  position,
  onHeight,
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

  const toolbarRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = toolbarRef.current;

    if (!element || !onHeight) {
      return;
    }

    function measure(): void {
      if (element) {
        onHeight?.(element.offsetHeight);
      }
    }

    measure();
    const observer = new ResizeObserver(measure);

    observer.observe(element);

    return () => {
      return observer.disconnect();
    };
  }, [
    onHeight
  ]);

  return (
    <div
      ref={toolbarRef}
      className={styles.toolbar}
      data-floating={floating}
      data-capture-controls
      style={position}>
      <div
        className={styles.row}
        role="toolbar"
        aria-label={t("common:annotationTools")}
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
          aria-label={t("common:editHistory")}>
          <button
            title={t("common:undo")}
            aria-label={t("common:undo")}
            disabled={!undo}
            onClick={undo}>
            <Undo2 />
          </button>

          <button
            title={t("common:redo")}
            aria-label={t("common:redo")}
            disabled={!redo}
            onClick={redo}>
            <Redo2 />
          </button>

          <button
            title={t("common:clearAllAnnotationsWhileKeepingTheOriginalAnd")}
            aria-label={t("common:clearAnnotations")}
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
