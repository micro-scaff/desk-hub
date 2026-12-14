import {
  useLayoutEffect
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
  paint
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
    image, canvas, overlay, tool, marks, selection, commit, copy
  } = props;

  const {
    draft, label, dragging, clearLabel, start, update, stop
  } = useBoardDrag(props);

  const {
    naturalWidth: width, naturalHeight: height
  } = image;

  useLayoutEffect(() => {
    if (!canvas.current) {
      return;
    }

    const context = getCanvasContext(canvas.current);

    // 从原图逐层重绘，拖动中的草稿始终置于已提交标注之上。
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

  const boardSize = overlay ? {} : {
    width: `min(100cqw, ${100 * width / height}cqh)`,
    height: `min(100cqh, ${100 * height / width}cqw)`
  };

  return (
    <div
      className={styles.board}
      data-overlay={overlay}
      style={boardSize}
      onPointerDown={start}
      onPointerMove={event => {
        return update(event);
      }}
      onPointerUp={event => {
        update(event, true);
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

            clearLabel();
          }} />
      )}
    </div>
  );
}
