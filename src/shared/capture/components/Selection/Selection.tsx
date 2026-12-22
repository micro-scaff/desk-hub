import type {
  JSX
} from "react";

import type {
  TDrawingTool
} from "../../utils/drawing";
import type {
  IRect
} from "../../utils/geometry";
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

export default function Selection({
  selection, width, height, tool, overlay, dragging, hasMarks, select, toolbarHeight
}: ISelectionProps): JSX.Element {
  const controls = overlay ? tool !== "object" && tool !== "lasso" : tool === "select";

  const cropped = selection && (selection.width !== width || selection.height !== height);

  const cursor = tool === "select" && (overlay || cropped) ? "move" : (tool === "text" ? "text" : "crosshair");

  const left = `${((selection?.x ?? 0) / width) * 100}%`;

  const top = `${((selection?.y ?? 0) / height) * 100}%`;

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

      {selection ? (
        <div
          className={styles.selection}
          data-overlay={overlay}
          data-crop={controls}
          style={{
            left,
            top,
            width: `${selection.width / width * 100}%`,
            height: `${selection.height / height * 100}%`,
            cursor: !overlay && tool === "object" ? "default" : cursor
          }}>
          {controls && handles.map(([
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

          {!overlay && controls && dragging && (
            <span
              className={styles.size}
              style={{
                top: selection.y < 40 * (window.devicePixelRatio || 1) ? "8px" : "-32px"
              }}>
              {`${selection.width} × ${selection.height}`}
            </span>
          )}
        </div>
      ) : <div className={styles.shade} />}

      {overlay && controls && (
        <SizeControls
          width={width}
          height={height}
          selection={selection}
          select={select}
          dragging={dragging}
          toolbarHeight={toolbarHeight}
          hasMarks={hasMarks} />
      )}

      {overlay && tool === "select" && !dragging && (
        <PrecisionCursor
          width={width}
          height={height}
          select={select} />
      )}
    </>
  );
}
