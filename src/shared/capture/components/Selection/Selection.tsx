/**
 * 在截图画板上组合鼠标选框、窗口预览和精确取点。
 */
import {
  use,
  useState
} from "react";

import type {
  TDrawingTool
} from "../../utils/drawing";
import type {
  IRect
} from "../../utils/geometry";
import windowAt from "../../utils/drag/windowAt";
import CaptureContext from "../Overlay/CaptureContext";
import PrecisionCursor from "./PrecisionCursor";
import SizeControls from "./SizeControls";
import styles from "./Selection.module.css";

interface ISelectionProps {
  selection?: IRect;
  tool: TDrawingTool;
  width: number;
  height: number;
  overlay: boolean;
  dragging: boolean;
  hasMarks: boolean;
  toolbarHeight?: number;
  select: (box: IRect) => void;
}

const handles = [
  [
    "nw",
    0,
    0
  ],
  [
    "n",
    50,
    0
  ],
  [
    "ne",
    100,
    0
  ],
  [
    "e",
    100,
    50
  ],
  [
    "se",
    100,
    100
  ],
  [
    "s",
    50,
    100
  ],
  [
    "sw",
    0,
    100
  ],
  [
    "w",
    0,
    50
  ]
] as const;

/**
 * 绘制选区和手柄，悬停窗口只做预览，不传给输出工具和尺寸编辑器。
 * @param props 选区、画板边界与手势状态。
 * @returns 选区遮罩及控制栏。
 */
export default function Selection(props: ISelectionProps): React.JSX.Element {
  const {
    selection, width, height, tool, overlay, dragging, hasMarks, select, toolbarHeight
  } = props;

  const {
    windows, cursor: initial
  } = use(CaptureContext);

  const [
    hovered,
    setHovered
  ] = useState(() => {
    return windowAt(windows, initial);
  });

  const active = overlay && tool === "select" && !dragging;

  const candidate = active && !selection ? hovered : undefined;

  const box = selection ?? candidate;

  const controls = overlay ? tool !== "object" && tool !== "lasso" : tool === "select";

  const cropped = selection && (selection.width !== width || selection.height !== height);

  const cursor = tool === "select" && (overlay || cropped) ? "move" : (tool === "text" ? "text" : "crosshair");

  const left = `${((box?.x ?? 0) / width) * 100}%`;

  const top = `${((box?.y ?? 0) / height) * 100}%`;

  const right = selection && `${((selection.x + selection.width) / width) * 100}%`;

  const bottom = selection && `${((selection.y + selection.height) / height) * 100}%`;

  return (
    <>
      {!overlay && cropped && (
        <div
          className={styles.mask}
          style={{
            clipPath: `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${left} ${top}, ${right} ${top}, ${right} ${bottom}, ${left} ${bottom}, ${left} ${top})`,
            cursor: controls ? "crosshair" : "default"
          }}
          onPointerDown={event => {
            if (!controls) {
              event.stopPropagation();
            }
          }} />
      )}

      {box ? (
        <div
          className={styles.selection}
          data-overlay={overlay}
          data-candidate={Boolean(candidate)}
          data-crop={controls}
          style={{
            left,
            top,
            width: `${box.width / width * 100}%`,
            height: `${box.height / height * 100}%`,
            cursor: !overlay && tool === "object" ? "default" : cursor
          }}>
          {selection && controls && handles.map(([
            direction,
            x,
            y
          ]) => {
            return (
              <div
                key={direction}
                data-direction={direction}
                className={styles.handle}
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  cursor: `${direction}-resize`
                }} />
            );
          })}

          {(candidate || (!overlay && controls && dragging)) && (
            <span
              className={styles.size}
              style={{
                top: box.y < 40 * (window.devicePixelRatio || 1) ? "8px" : "-32px"
              }}>
              {`${box.width} × ${box.height}`}
            </span>
          )}
        </div>
      ) : <div className={styles.shade} />}

      {overlay && controls && (
        <SizeControls
          width={width}
          height={height}
          selection={selection}
          windowHint={Boolean(candidate)}
          select={select}
          dragging={dragging}
          toolbarHeight={toolbarHeight}
          hasMarks={hasMarks} />
      )}

      {active && (
        <PrecisionCursor
          key={selection ? "selected" : "initial"}
          width={width}
          height={height}
          hover={selection ? undefined : setHovered}
          select={select} />
      )}
    </>
  );
}
