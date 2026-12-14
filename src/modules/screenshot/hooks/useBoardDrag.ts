import {
  useRef,
  useState
} from "react";
import type {
  PointerEvent
} from "react";

import type {
  IBoardControls
} from "../types";
import type {
  IShape
} from "../utils/drawing";
import {
  beginDrag,
  extendMark,
  selectionAt
} from "../utils/drag";
import type {
  TDrag
} from "../utils/drag";
import {
  imageBounds,
  toPoint
} from "../utils/geometry";

interface IDragState {
  draft?: IShape;
  label?: IShape;
  dragging: boolean;
  clearLabel: () => void;
  start: (event: PointerEvent<HTMLDivElement>) => void;
  update: (event: PointerEvent<HTMLDivElement>, final?: boolean) => void;
  stop: (event: PointerEvent<HTMLDivElement>, cancelled?: boolean) => void;
}

/** 按指针编号跟踪拖拽，避免其他触点改写或提前结束当前操作。 */
export default function useBoardDrag({
  image, canvas, tool, color, selection, select, commit
}: IBoardControls): IDragState {
  const bounds = imageBounds(image);

  const dragRef = useRef<(TDrag & { pointerId: number }) | undefined>(undefined);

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

  function start(event: PointerEvent<HTMLDivElement>): void {
    if (event.button !== 0 || dragRef.current || !canvas.current || event.target instanceof HTMLInputElement) {
      return;
    }

    if (label) {
      event.currentTarget.querySelector("input")?.blur();

      return;
    }

    const rect = canvas.current.getBoundingClientRect();

    const point = toPoint(event, rect, bounds);

    const {
      direction
    } = (event.target as HTMLElement).dataset;

    const action = beginDrag({
      point,
      selection,
      direction,
      tool,
      color,
      scale: bounds.width / rect.width
    });

    if (action.type === "select") {
      select(undefined);
    } else if (action.type === "paint" && action.mark.tool === "text") {
      event.preventDefault(); // 避免画布抢走新建文本框的焦点。
      setLabel(action.mark);

      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      ...action,
      pointerId: event.pointerId
    };
    setDragging(true);
  }

  function update(event: PointerEvent<HTMLDivElement>, final = false): void {
    const action = dragRef.current;

    if (!action || action.pointerId !== event.pointerId || !canvas.current) {
      return;
    }

    const rect = canvas.current.getBoundingClientRect();

    const point = toPoint(event, rect, bounds, action.type === "paint" ? action.bounds : bounds);

    if (action.type !== "paint") {
      if (action.type === "select" && (point.x !== action.start.x || point.y !== action.start.y)) {
        action.moved = true;
      }

      select(selectionAt(action, point, bounds, final));

      return;
    }

    action.mark = extendMark(action.mark, point);

    if (final) {
      const [
        origin
      ] = action.mark.points;

      // 零面积的遮挡不会修改像素，跳过提交，保留已有的重做记录。
      const mask = action.mark.tool === "mosaic" || typeof action.mark.tool === "object";

      if (mask && (origin.x === point.x || origin.y === point.y)) {
        return;
      }

      commit(action.mark);
    } else {
      setDraft(action.mark);
    }
  }

  function stop(event: PointerEvent<HTMLDivElement>, cancelled = false): void {
    const action = dragRef.current;

    if (!action || action.pointerId !== event.pointerId) {
      return;
    }

    // 系统取消手势或提前丢失指针捕获时，撤回这次拖动中的临时选区。
    if (cancelled && action.type !== "paint") {
      select(action.type === "select" ? action.previous : action.box);
    }

    dragRef.current = undefined;
    setDraft(undefined);
    setDragging(false);
  }

  return {
    draft,
    label,
    dragging,
    clearLabel: () => {
      return setLabel(undefined);
    },
    start,
    update,
    stop
  };
}
