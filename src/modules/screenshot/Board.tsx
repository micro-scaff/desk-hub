import {
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type {
  JSX,
  PointerEvent,
  RefObject
} from "react";

import {
  getCanvasContext
} from "@/shared/image/input";

import {
  clamp,
  paint,
  rectangle,
  resize
} from "./drawing";
import type {
  IPoint,
  IRect,
  IShape,
  TDrawingTool
} from "./drawing";
import styles from "./screenshot.module.css";

interface IBoardProps {
  image: HTMLImageElement;
  canvas: RefObject<HTMLCanvasElement | null>;
  overlay: boolean;
  tool: TDrawingTool;
  color: string;
  marks: IShape[];
  selection?: IRect;
  select: (selection?: IRect) => void;
  commit: (mark: IShape) => void;
  copy: () => void;
}

type TDrag =
  | {
    type: "select";
    start: IPoint;
    previous?: IRect;
  }
  | {
    type: "move";
    start: IPoint;
    box: IRect;
  }
  | {
    type: "resize";
    direction: string;
    box: IRect;
  }
  | {
    type: "paint";
    mark: IShape;
    bounds: IRect;
  };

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

export default function Board({
  image, canvas, overlay, tool, color, marks, selection, select, commit, copy
}: IBoardProps): JSX.Element {
  const dragRef = useRef<TDrag | undefined>(undefined);

  const [
    draft,
    setDraft
  ] = useState<IShape>();

  const [
    label,
    setLabel
  ] = useState<IShape>();

  const [
    dragging,
    setDragging
  ] = useState(false);

  const {
    naturalWidth: width, naturalHeight: height
  } = image;

  useLayoutEffect(() => {
    if (!canvas.current) {
      return;
    }

    const context = getCanvasContext(canvas.current);

    context.clearRect(0, 0, image.naturalWidth, image.naturalHeight);
    context.drawImage(image, 0, 0);

    for (const mark of marks) {
      paint(context, mark);
    }

    if (draft) {
      paint(context, draft);
    }
  }, [
    canvas,
    image,
    marks,
    draft
  ]);

  useLayoutEffect(() => {
    if (overlay) {
      window.deskHub.capture.ready();
    }
  }, [
    overlay
  ]);

  // Coordinates, annotation widths and crops always refer to actual source pixels.
  const imageBounds = {
    x: 0,
    y: 0,
    width,
    height
  };

  function toPoint(event: PointerEvent, rect: DOMRect, bounds: IRect = imageBounds): IPoint {
    return {
      x: clamp(Math.round((event.clientX - rect.left) * width / rect.width), bounds.x, bounds.x + bounds.width),
      y: clamp(Math.round((event.clientY - rect.top) * height / rect.height), bounds.y, bounds.y + bounds.height)
    };
  }

  function start(event: PointerEvent<HTMLDivElement>): void {
    if (event.button !== 0 || dragRef.current || !canvas.current || event.target instanceof HTMLInputElement) {
      return;
    }

    if (label) {
      event.currentTarget.querySelector("input")?.blur();

      return;
    }

    const rect = canvas.current.getBoundingClientRect();

    const point = toPoint(event, rect);

    const {
      direction
    } = (event.target as HTMLElement).dataset;

    const inside = selection && point.x >= selection.x && point.y >= selection.y &&
      point.x <= selection.x + selection.width && point.y <= selection.y + selection.height;

    if (selection && direction) {
      dragRef.current = {
        type: "resize",
        direction,
        box: selection
      };
    } else if (!selection || !inside) {
      dragRef.current = {
        type: "select",
        start: point,
        previous: selection
      };
      select(undefined);
    } else if (tool === "select") {
      dragRef.current = {
        type: "move",
        start: point,
        box: selection
      };
    } else {
      const lineWidth = 2.5 * width / rect.width;

      const mark: IShape = {
        tool,
        points: [
          point
        ],
        color,
        lineWidth
      };

      if (tool === "text") {
        event.preventDefault(); // Keep focus in the input created by this pointer event.
        setLabel(mark);

        return;
      }

      dragRef.current = {
        type: "paint",
        mark,
        bounds: selection
      };
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function update(event: PointerEvent<HTMLDivElement>, final = false): void {
    const action = dragRef.current;

    if (!action || !canvas.current) {
      return;
    }

    const rect = canvas.current.getBoundingClientRect();

    const point = toPoint(event, rect, action.type === "paint" ? action.bounds : imageBounds);

    switch (action.type) {
      case "select": {
        const next = rectangle(action.start, point);

        if (next.width && next.height) {
          select(next);
        } else if (final) {
          select(action.previous ?? imageBounds);
        }

        break;
      }
      case "move": {
        const {
          box, start
        } = action;

        select({
          ...box,
          x: clamp(box.x + point.x - start.x, 0, width - box.width),
          y: clamp(box.y + point.y - start.y, 0, height - box.height)
        });

        break;
      }
      case "resize": {
        const box = resize(action.box, action.direction, point);

        if (box.width && box.height) {
          select(box);
        }

        break;
      }
      case "paint": {
        const {
          mark
        } = action;

        const points = mark.tool === "pen" ? [
          ...mark.points,
          point
        ] : [
          mark.points[0],
          point
        ];

        action.mark = {
          ...mark,
          points
        };

        if (final) {
          commit(action.mark);
        } else {
          setDraft(action.mark);
        }

        break;
      }

      // No default
    }
  }

  function stop(): void {
    dragRef.current = undefined;
    setDraft(undefined);
    setDragging(false);
  }

  const boardSize = overlay ? {} : {
    width: `min(100cqw, ${100 * width / height}cqh)`,
    height: `min(100cqh, ${100 * height / width}cqw)`
  };

  return (
    <div
      className={styles.board}
      style={boardSize}
      onPointerDown={start}
      onPointerMove={event => {
        return update(event);
      }}
      onPointerUp={event => {
        update(event, true);
        stop();
      }}
      onPointerCancel={stop}
      onDoubleClick={event => {
        if (tool === "select" && selection && !(event.target as HTMLElement).dataset.direction) {
          copy();
        }
      }}>
      <canvas
        ref={canvas}
        width={width}
        height={height} />

      {selection && (
        <div
          className={styles.selection}
          style={{
            left: `${selection.x / width * 100}%`,
            top: `${selection.y / height * 100}%`,
            width: `${selection.width / width * 100}%`,
            height: `${selection.height / height * 100}%`,
            cursor: tool === "select" ? "move" : (tool === "text" ? "text" : "crosshair")
          }}>
          {handles.map(([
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

          {(overlay || dragging) && (
            <span
              className={styles.size}
              style={{
                top: selection.y < 40 * (window.devicePixelRatio || 1) ? "8px" : "-32px"
              }}>
              {`${selection.width} × ${selection.height}`}
            </span>
          )}
        </div>
      )}

      {!selection && (
        <div className={styles.shade}>
          {!dragging && <span>拖动框选截图区域，单击选中全屏，Esc 退出</span>}
        </div>
      )}

      {label && (
        <input
          className={styles.label}
          aria-label="输入标注文字"
          autoFocus
          style={{
            left: `${label.points[0].x / width * 100}%`,
            top: `${label.points[0].y / height * 100}%`,
            color: label.color
          }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) {
              return;
            }

            if (event.key === "Escape") {
              event.currentTarget.value = "";
            }

            if (event.key === "Enter" || event.key === "Escape") {
              event.currentTarget.blur();
            }

            event.stopPropagation();
          }}
          onBlur={event => {
            if (event.currentTarget.value.trim()) {
              commit({
                ...label,
                text: event.currentTarget.value
              });
            }

            setLabel(undefined);
          }} />
      )}
    </div>
  );
}
