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

import t from "@/i18";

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
  const bounds = imageBounds(image);

  const cropped = selection && (selection.width !== bounds.width || selection.height !== bounds.height);

  const shortcut = window.deskHub.mac ? "⌘ A" : "Ctrl + A";

  return (
    <footer className={styles.status}>
      <div className={styles.metadata}>
        <ImageIcon />

        <span title={t("common:sourceImageSize")}>
          {`${bounds.width} × ${bounds.height} px`}
        </span>

        {cropped && (
          <span
            className={styles.cropSize}
            title={t("common:currentSelectionSize")}>
            {t("common:selectionPx", {
              value1: String(selection.width),
              value2: String(selection.height)
            })}
          </span>
        )}

        {cropped && (
          <button
            className={styles.restore}
            title={tool === "select" ? t("common:restoreOriginalSelection", {
              value1: shortcut
            }) : t("common:restoreOriginalSelection2")}
            onClick={() => {
              select(bounds);
            }}>
            {t("common:cancelCrop")}
          </button>
        )}

        <span className={styles.tool}>
          {typeof tool === "string" ? names.get(tool) : t("common:imageCover")}
        </span>
      </div>

      <div
        className={styles.fit}
        role="group"
        aria-label={t("common:canvasDisplayMode")}>
        <button
          title={t("common:fitWidth")}
          aria-pressed={mode === "width"}
          onClick={() => {
            return zoom("width");
          }}>
          <MoveHorizontal />
          {t("common:fitWidth2")}
        </button>

        <button
          title={t("common:fitWindow")}
          aria-pressed={mode === "all"}
          onClick={() => {
            return zoom("all");
          }}>
          <Maximize />
          {t("common:fullImage")}
        </button>
      </div>

      <div className={styles.zoom}>
        <button
          title={t("common:zoomOut")}
          aria-label={t("common:zoomOut")}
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
          aria-label={t("common:resetZoomTo100")}
          title={t("common:resetZoomTo100")}
          onClick={() => {
            return zoom(1);
          }}>
          {`${Math.round(scale * 100) || "<1"}%`}
        </button>

        <button
          title={t("common:zoomIn")}
          aria-label={t("common:zoomIn")}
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
