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
import useObjectGesture from "../../hooks/useObjectGesture";
import useObjectKeys from "../../hooks/useObjectKeys";
import type {
  IBoardControls
} from "../../types";
import {
  paintCommitted
} from "../../utils/drawing";
import {
  imageBounds,
  toPoint
} from "../../utils/geometry";
import Handles from "./Handles";
import LabelInput from "./LabelInput";
import styles from "./Board.module.css";

interface IBoardProps extends IBoardControls {
  overlay: boolean;
  copy: () => void;
}

export default function Board(props: IBoardProps): JSX.Element {
  const {
    image, canvas, overlay, tool, marks, objects, commit, copy, replace, polyline: poly
  } = props;

  const {
    preview, selection, label, dragging, setLabel, start, update, stop
  } = useBoardDrag(props, poly.append);

  const edit = useObjectGesture(props);

  const picking = tool === "object" || tool === "lasso";

  const sceneRef = useRef<ReturnType<typeof paintCommitted> | undefined>(undefined);

  const bounds = imageBounds(image);

  const {
    width, height
  } = bounds;

  const scene = edit.draft ?? marks;

  const active = dragging || Boolean(edit.draft || edit.outline);

  useObjectKeys(props, Boolean(poly.line), poly.finish);

  useLayoutEffect(() => {
    if (canvas.current) {
      sceneRef.current = paintCommitted(getCanvasContext(canvas.current), image, scene, sceneRef.current);
    }
  }, [
    canvas,
    image,
    scene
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

  function finish(value: string): void {
    if (label && value.trim() && label.text !== value) {
      const next = {
        ...label,
        text: value
      };

      if (label.id) {
        replace(marks.map(mark => {
          return mark === label ? next : mark;
        }));
      } else {
        commit(next);
      }
    }

    setLabel(undefined);
  }

  return (
    <div
      className={styles.board}
      data-overlay={overlay}
      data-dragging={active}
      style={boardSize}
      onPointerDown={picking ? edit.start : start}
      onPointerMove={event => {
        if (picking) {
          edit.drag(event);
        } else if (poly.line) {
          poly.setCursor(toPoint(event, event.currentTarget.getBoundingClientRect(), bounds, selection));
        } else {
          update(event);
        }
      }}
      onPointerUp={event => {
        if (picking) {
          edit.drag(event, true);
        } else {
          stop(event);
        }
      }}
      onPointerCancel={event => {
        edit.cancel();
        stop(event, true);
      }}
      onLostPointerCapture={event => {
        if (event.target !== event.currentTarget) {
          return;
        }

        edit.cancel();
        stop(event, true);
      }}
      onDoubleClick={event => {
        if (poly.line) {
          poly.finish();
        } else if (picking && objects[0]?.tool === "text") {
          setLabel(objects[0]);
        } else if (tool === "select" && selection && !(event.target as HTMLElement).dataset.direction) {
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
        dragging={active}
        select={props.select}
        hasMarks={marks.length > 0} />

      <Handles
        width={width}
        height={height}
        line={poly.line}
        cursor={poly.cursor}
        objects={scene.filter(mark => {
          return objects.some(item => {
            return item.id === mark.id;
          });
        })}
        outline={edit.outline} />

      {label && (
        <LabelInput
          label={label}
          image={bounds}
          finish={finish} />
      )}
    </div>
  );
}
