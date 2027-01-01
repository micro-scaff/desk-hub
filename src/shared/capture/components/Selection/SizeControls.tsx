/**
 * 展示截图选区操作、大小与当前取点快捷键提示。
 */
import {
  use,
  useState
} from "react";

import {
  Fullscreen,
  Lock,
  LockOpen
} from "lucide-react";

import t from "@/i18";
import selectionDefaults from "@/settings/schema/selectionDefaults";
import formatShortcut from "@/shared/utils/formatShortcut";

import SelectionKeysContext from "../../SelectionKeysContext";
import type {
  IRect
} from "../../utils/geometry";
import CaptureContext from "../Overlay/CaptureContext";
import toolbarPosition from "../Editor/toolbarPosition";
import cursorDirections from "./cursorDirections";
import pixelUnit from "./pixelUnit";
import Refresh from "./Refresh";
import SizeDialog from "./SizeDialog";
import styles from "./Selection.module.css";

interface IProps {
  selection?: IRect;
  windowHint: boolean;
  width: number;
  height: number;
  dragging: boolean;
  hasMarks: boolean;
  toolbarHeight?: number;
  select: (box: IRect) => void;
}

/**
 * 为自定义按键标明对应方向，默认按键直接展示箭头。
 * @param keys 当前选区的方向按键设置。
 * @returns 按照上下左右排列的取点按键提示。
 */
function moveHint(keys: typeof selectionDefaults): string {
  const {
    mac
  } = window.deskHub;

  return cursorDirections.map(direction => {
    const arrow = formatShortcut(selectionDefaults[direction], mac);

    return keys[direction] === selectionDefaults[direction] ? arrow : `${arrow} ${formatShortcut(keys[direction], mac)}`;
  }).join(" ");
}

/**
 * 根据选区状态展示操作提示或尺寸工具。
 * @param props 截图选区、候选窗口状态和调整回调。
 * @returns 操作栏，未拖出有效矩形时隐藏。
 */
export default function SizeControls(props: IProps): React.JSX.Element | null {
  const {
    selection, windowHint, width, height, select, dragging, hasMarks, toolbarHeight
  } = props;

  const {
    ratio, setRatio
  } = use(CaptureContext);

  const keys = use(SelectionKeysContext);

  const [
    dip,
    setDip
  ] = useState(false);

  const [
    editing,
    setEditing
  ] = useState(false);

  if (!selection && dragging) {
    return null;
  }

  const sx = width / window.innerWidth;

  const sy = height / window.innerHeight;

  const scales = {
    x: dip ? sx : 1,
    y: dip ? sy : 1
  };

  const x = selection ? selection.x / sx : 0;

  const unit = dip ? "DIP" : "px";

  return (
    <div
      className={styles.controls}
      data-dragging={dragging}
      data-capture-controls
      style={{
        left: selection ? `clamp(6px, ${x}px, calc(100% - 278px))` : "50%",
        top: selection ? toolbarPosition(selection, width, height, window, toolbarHeight).controlsTop : 24,
        transform: selection ? undefined : "translateX(-50%)"
      }}
      onPointerDown={event => {
        return event.stopPropagation();
      }}
      onDoubleClick={event => {
        return event.stopPropagation();
      }}>
      {selection ? (
        <>
          <button
            aria-label={t("common:adjustSelectionSize")}
            title={t("common:adjustSizeAnchorAndAspectRatio")}
            onClick={() => {
              return setEditing(true);
            }}>
            {`${pixelUnit(selection.width, scales.x)} × ${pixelUnit(selection.height, scales.y)}`}
          </button>

          <button
            title={t("common:switchPxDIP")}
            aria-label={t("common:switchSizeUnit")}
            onClick={() => {
              return setDip(!dip);
            }}>
            {unit}
          </button>

          <button
            aria-label={t("common:lockAspectRatio")}
            title={t((ratio) ? "common:unlockAspectRatio" : "common:lockCurrentAspectRatio")}
            aria-pressed={Boolean(ratio)}
            onClick={() => {
              return setRatio?.(ratio ? undefined : selection.width / selection.height);
            }}>
            {ratio ? <Lock size={15} /> : <LockOpen size={15} />}
          </button>
        </>
      ) : (
        <span>
          {t(windowHint ? "common:windowSelectionHint" : "common:dragToSelectClickForFullScreenArrow", {
            move: moveHint(keys),
            cancel: formatShortcut(keys.cancel, window.deskHub.mac)
          })}
        </span>
      )}

      {!selection && setRatio && (
        <button
          title={t("common:selectFullScreen")}
          aria-label={t("common:selectFullScreen")}
          onClick={() => {
            select({
              x: 0,
              y: 0,
              width,
              height
            });
          }}>
          <Fullscreen size={15} />
        </button>
      )}

      <Refresh
        selection={selection}
        hasMarks={hasMarks}
        dragging={dragging} />

      {editing && selection && (
        <SizeDialog
          box={selection}
          width={width}
          height={height}
          scales={scales}
          dip={dip}
          select={select}
          close={() => {
            return setEditing(false);
          }} />
      )}
    </div>
  );
}
