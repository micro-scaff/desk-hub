import {
  use,
  useState
} from "react";

import {
  Lock,
  LockOpen
} from "lucide-react";

import t from "@/i18";

import type {
  IRect
} from "../../utils/geometry";
import CaptureContext from "../Overlay/CaptureContext";
import toolbarPosition from "../Editor/toolbarPosition";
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
          {windowHint ? t("common:windowSelectionHint", {
            value1: window.deskHub.mac ? "⌘A" : "Ctrl+A"
          }) : t("common:dragToSelectClickForFullScreenArrow")}
        </span>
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
