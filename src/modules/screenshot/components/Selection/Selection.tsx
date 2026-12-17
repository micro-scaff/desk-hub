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
  selection, width, height, tool, overlay, dragging, hasMarks, select
}: ISelectionProps): JSX.Element {
  const controls = tool !== "object" && tool !== "lasso";

  return (
    <>
      {selection ? (
        <div
          className={styles.selection}
          style={{
            left: `${selection.x / width * 100}%`,
            top: `${selection.y / height * 100}%`,
            width: `${selection.width / width * 100}%`,
            height: `${selection.height / height * 100}%`,
            cursor: tool === "select" ? "move" : (tool === "text" ? "text" : "crosshair")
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
