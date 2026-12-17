import type {
  JSX
} from "react";

import {
  ImageIcon,
  Maximize,
  Minus,
  MoveHorizontal,
  Plus
} from "lucide-react";

import type {
  IBoardControls
} from "../../types";
import {
  imageBounds
} from "../../utils/geometry";
import type canvasViewport from "../../utils/geometry/canvasViewport";
import groups from "../ToolPicker/toolGroups";
import styles from "./CanvasStage.module.css";

interface IProps {
  board: IBoardControls;
  view: ReturnType<typeof canvasViewport>;
  mode: "width" | "all" | number;
  zoom: (value: "width" | "all" | number) => void;
}

const names = new Map<string, string>([
  [
    "select",
    "裁剪"
  ],
  [
    "lens",
    "放大镜"
  ]
]);

for (const [
  , items
] of groups) {
  for (const [
    id,
    name
  ] of items) {
    names.set(id, name);
  }
}

export default function CanvasStatus({
  board: {
    image, tool, selection, select
  }, view: {
    smaller, larger, scale
  }, mode, zoom
}: IProps): JSX.Element {
  const cropped = selection && (selection.width !== image.naturalWidth || selection.height !== image.naturalHeight);

  const shortcut = window.deskHub.mac ? "⌘ A" : "Ctrl + A";

  return (
    <footer className={styles.status}>
      <div className={styles.metadata}>
        <ImageIcon />

        <span title="原图尺寸">
          {`${image.naturalWidth} × ${image.naturalHeight} px`}
        </span>

        {cropped && (
          <span
            className={styles.cropSize}
            title="当前选区尺寸">
            {`选区 ${selection.width} × ${selection.height} px`}
          </span>
        )}

        {cropped && (
          <button
            className={styles.restore}
            title={tool === "select" ? `恢复原图选区 (${shortcut})` : "恢复原图选区"}
            onClick={() => {
              select(imageBounds(image));
            }}>
            取消裁剪
          </button>
        )}

        <span className={styles.tool}>
          {typeof tool === "string" ? names.get(tool) : "图片遮挡"}
        </span>
      </div>

      <div
        className={styles.fit}
        role="group"
        aria-label="画布显示方式">
        <button
          title="适应宽度"
          aria-pressed={mode === "width"}
          onClick={() => {
            return zoom("width");
          }}>
          <MoveHorizontal />
          适宽
        </button>

        <button
          title="适应窗口"
          aria-pressed={mode === "all"}
          onClick={() => {
            return zoom("all");
          }}>
          <Maximize />
          整图
        </button>
      </div>

      <div className={styles.zoom}>
        <button
          title="缩小"
          aria-label="缩小"
          disabled={smaller === undefined}
          onClick={() => {
            if (smaller !== undefined) {
              zoom(smaller);
            }
          }}>
          <Minus />
        </button>

        <button
          className={styles.percent}
          aria-label="恢复到 100% 缩放"
          title="恢复到 100% 缩放"
          onClick={() => {
            return zoom(1);
          }}>
          {`${Math.round(scale * 100) || "<1"}%`}
        </button>

        <button
          title="放大"
          aria-label="放大"
          disabled={larger === undefined}
          onClick={() => {
            if (larger !== undefined) {
              zoom(larger);
            }
          }}>
          <Plus />
        </button>
      </div>
    </footer>
  );
}
