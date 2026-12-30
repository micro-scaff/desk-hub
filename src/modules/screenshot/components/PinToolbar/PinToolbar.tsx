import type {
  JSX
} from "react";

import {
  ArrowUpRight,
  Copy,
  Crop,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  RotateCcw,
  RotateCw,
  Square,
  Type,
  Undo2,
  X
} from "lucide-react";

import t from "@/i18";
import type {
  TDrawingTool
} from "@/shared/capture/utils/drawing";
import navigateAnnotationBar from "@/shared/capture/components/Toolbar/navigateAnnotationBar";

import type IPinState from "../../types/IPinState";
import type TPinCommand from "../../types/TPinCommand";
import styles from "./PinToolbar.module.css";

interface IProps {
  state: IPinState;
  run: (action: TPinCommand) => Promise<void>;
  draw: (tool: TDrawingTool) => void;
}

const brushes = [
  [
    "pen",
    "标注图片",
    Pencil
  ],
  [
    "rectangle",
    "矩形",
    Square
  ],
  [
    "arrow",
    "箭头",
    ArrowUpRight
  ],
  [
    "text",
    "文字",
    Type
  ]
] as const;

/**
 * 在贴图上提供窗口操作与常用标注工具。
 * @param props 当前贴图与操作入口。
 * @param props.state 用于决定按钮可用性的贴图状态。
 * @param props.run 执行贴图命令。
 * @param props.draw 以指定绘制工具进入标注模式。
 * @returns 贴图悬浮工具栏。
 */
export default function PinToolbar({
  state, run, draw
}: IProps): JSX.Element {
  function action(command: TPinCommand, title: string, icon: typeof Pin, disabled = false): JSX.Element {
    const Icon = icon;

    return (
      <button
        type="button"
        title={title}
        aria-label={title}
        data-action={command}
        disabled={disabled}
        aria-pressed={command === "toggle" ? state.pinned : undefined}
        onClick={() => {
          void run(command);
        }}>
        <Icon aria-hidden />
      </button>
    );
  }

  return (
    <div
      role="toolbar"
      data-control="true"
      data-card={Boolean(state.card)}
      aria-label={t("screenshot:pinTools")}
      onKeyDown={navigateAnnotationBar}
      className={styles.actions}>
      {action("toggle", state.pinned ? "取消置顶 (T)" : "始终置顶 (T)", state.pinned ? Pin : PinOff)}

      {state.card ? action("copy", "复制内容", Copy) : (
        <>
          {brushes.map(([
            tool,
            title,
            icon
          ]) => {
            const Icon = icon;

            return (
              <button
                key={tool}
                type="button"
                title={tool === "pen" ? t("screenshot:annotateImageE") : title}
                aria-label={title}
                data-action={tool}
                onClick={() => {
                  draw(tool);
                }}>
                <Icon aria-hidden />
              </button>
            );
          })}

          {action("left", "左转 90°", RotateCcw)}
          {action("right", "右转 90°", RotateCw)}
          {action("crop", "裁剪图片", Crop)}
          {action("undo", "撤销编辑", Undo2, !state.canUndo)}
          {action("copy", "复制图片", Copy)}
        </>
      )}

      {action("thumb", state.thumb ? "还原缩略图 (M)" : "快速缩略 (M)", state.thumb ? Maximize2 : Minimize2)}
      {action("edit", "更多贴图操作", MoreHorizontal)}
      {action("close", "关闭贴图 (Esc)", X)}
    </div>
  );
}
