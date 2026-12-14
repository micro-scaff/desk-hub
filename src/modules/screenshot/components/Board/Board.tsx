import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  JSX
} from "react";

import {
  getCanvasContext
} from "@/shared/utils/image";

import Selection from "../Selection/Selection";
import {
  useBoardDrag
} from "../../hooks";
import type {
  IBoardControls
} from "../../types";
import {
  paintCommitted
} from "../../utils/drawing";
import type {
  TAnnotation
} from "../../utils/drawing";
import styles from "./Board.module.css";

interface IBoardProps extends IBoardControls {
  overlay: boolean;
  marks: TAnnotation[];
  copy: () => void;
}

export default function Board(props: IBoardProps): JSX.Element {
  const {
    image, canvas, overlay, tool, marks, commit, copy
  } = props;

  const {
    preview, selection, label, dragging, clearLabel, start, update, stop
  } = useBoardDrag(props);

  const sceneRef = useRef<ReturnType<typeof paintCommitted> | undefined>(undefined);

  const {
    naturalWidth: width, naturalHeight: height
  } = image;

  useLayoutEffect(() => {
    if (!canvas.current) {
      return;
    }

    const context = getCanvasContext(canvas.current);

    sceneRef.current = paintCommitted(context, image, marks, sceneRef.current);
  }, [
    canvas,
    image,
    marks
  ]);

  useLayoutEffect(() => {
    if (overlay) {
      window.deskHub.capture.ready();
    }
  }, [
    overlay
  ]);

  const boardSize = overlay
    ? {}
    : {
      width: `min(100cqw, ${(100 * width) / height}cqh)`,
      height: `min(100cqh, ${(100 * height) / width}cqw)`
    };

  return (
    <div
      className={styles.board}
      data-overlay={overlay}
      data-dragging={dragging}
      style={boardSize}
      onPointerDown={start}
      onPointerMove={update}
      onPointerUp={event => {
        stop(event);
      }}
      onPointerCancel={event => {
        stop(event, true);
      }}
      onLostPointerCapture={event => {
        if (event.target === event.currentTarget) {
          stop(event, true);
        }
      }}
      onDoubleClick={event => {
        if (tool === "select" && selection && !(event.target as HTMLElement).dataset.direction) {
          copy();
        }
      }}>
      <canvas
        ref={canvas}
        width={width}
        height={height} />

      <canvas
        className={styles.preview}
        ref={preview}
        aria-hidden="true"
        width={0}
        height={0} />

      <Selection
        width={width}
        height={height}
        tool={tool}
        selection={selection}
        overlay={overlay}
        dragging={dragging} />

      {label && (
        <input
          className={styles.label}
          aria-label="输入标注文字"
          autoFocus
          style={{
            left: `${(label.points[0].x / width) * 100}%`,
            top: `${(label.points[0].y / height) * 100}%`,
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

            clearLabel();
          }} />
      )}
    </div>
  );
}
