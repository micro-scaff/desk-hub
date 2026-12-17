import {
  use,
  useState
} from "react";

import {
  Lock,
  LockOpen
} from "lucide-react";

import type {
  IRect
} from "../../utils/geometry";
import CaptureContext from "../Overlay/CaptureContext";
import pixelUnit from "./pixelUnit";
import Refresh from "./Refresh";
import SizeDialog from "./SizeDialog";
import styles from "./Selection.module.css";

interface IProps {
  selection?: IRect;
  width: number;
  height: number;
  dragging: boolean;
  hasMarks: boolean;
  select: (box: IRect) => void;
}

export default function SizeControls({
  selection, width, height, select, dragging, hasMarks
}: IProps): React.JSX.Element | null {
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

  const y = selection ? selection.y / sy : 0;

  const x = selection ? selection.x / sx : 0;

  const bottom = selection ? (selection.y + selection.height) / sy : 0;

  const aboveToolbar = bottom > window.innerHeight - 105;

  const unit = dip ? "DIP" : "px";

  return (
    <div
      className={styles.controls}
      data-dragging={dragging}
      style={{
        left: selection ? `clamp(6px, ${x}px, calc(100% - 278px))` : "50%",
        top: selection ? (y >= 45 && !aboveToolbar ? y - 42 : Math.min(y + 10, window.innerHeight - 45)) : 24,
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
            aria-label="调整选区尺寸"
            title="调整尺寸、锚点和长宽比"
            onClick={() => {
              return setEditing(true);
            }}>
            {`${pixelUnit(selection.width, scales.x)} × ${pixelUnit(selection.height, scales.y)}`}
          </button>

          <button
            title="切换 px / DIP"
            aria-label="切换尺寸单位"
            onClick={() => {
              return setDip(!dip);
            }}>
            {unit}
          </button>

          <button
            aria-label="锁定长宽比"
            title={ratio ? "解除比例锁定" : "锁定当前长宽比"}
            aria-pressed={Boolean(ratio)}
            onClick={() => {
              return setRatio?.(ratio ? undefined : selection.width / selection.height);
            }}>
            {ratio ? <Lock size={15} /> : <LockOpen size={15} />}
          </button>
        </>
      ) : <span>拖动框选 · 单击全屏 · 方向键精确取点 · Esc 退出</span>}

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
