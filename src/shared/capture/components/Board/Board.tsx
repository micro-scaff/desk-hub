/**
 * 在截图或贴图画板中绘制选区并处理鼠标标注。
 */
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
import useWindowClick from "../../hooks/useWindowClick";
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
import type {
  IRect
} from "../../utils/geometry";
import Handles from "./Handles";
import LabelInput from "./LabelInput";
import notifyOverlayReady from "./notifyOverlayReady";
import styles from "./Board.module.css";

interface IBoardProps extends IBoardControls {
  overlay: boolean;
  copy: () => void;
  toolbarHeight?: number;
  onSelectionPreview?: (box?: IRect) => void;
}

/**
 * 在原图上组合选区、标注绘制和对象编辑交互。
 * @param props 图像、画布引用及编辑操作。
 * @returns 可进行选区和标注操作的画板。
 */
export default function Board(props: IBoardProps): JSX.Element {
  const {
    image, canvas, overlay, tool, marks, objects, commit, replace, polyline: poly, onSelectionPreview
  } = props;

  const {
    pickWindow, doubleClick
  } = useWindowClick(props);

  const {
    preview, selection, label, dragging, setLabel, start, update
  } = useBoardDrag(props, poly.append, pickWindow);

  const edit = useObjectGesture(props);

  const picking = tool === "object" || tool === "lasso";

  const sceneRef = useRef<ReturnType<typeof paintCommitted> | undefined>(undefined);

  const bounds = imageBounds(image);

  const {
    width, height
  } = bounds;

  const scene = edit.draft ?? marks;

  const active = dragging || Boolean(edit.draft || edit.outline);

  // 选区预览与工具条同帧更新，松手后工具条恢复使用正式选区。
  useLayoutEffect(() => {
    onSelectionPreview?.(dragging ? selection : undefined);
  }, [
    dragging,
    selection,
    onSelectionPreview
  ]);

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
      return notifyOverlayReady();
    }
  }, [
    overlay
  ]);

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
      onDoubleClick={event => {
        if (poly.line) {
          poly.finish();
        } else if (picking && objects[0]?.tool === "text") {
          setLabel(objects[0]);
        } else if (tool === "select" && !(event.target as HTMLElement).dataset.direction) {
          doubleClick(selection);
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
        toolbarHeight={props.toolbarHeight}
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
          overlay={overlay}
          finish={finish} />
      )}
    </div>
  );
}
