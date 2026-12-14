import {
  useRef,
  useState
} from "react";
import type {
  PointerEvent,
  RefObject
} from "react";

import type {
  IShape,
  TDrawingTool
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
import type {
  IRect
} from "../utils/geometry";

interface IBoardControls {
  image: HTMLImageElement;
  canvas: RefObject<HTMLCanvasElement | null>;
  tool: TDrawingTool;
  color: string;
  selection?: IRect;
  select: (selection?: IRect) => void;
  commit: (mark: IShape) => void;
}

interface IDragState {
  draft?: IShape;
  label?: IShape;
  dragging: boolean;
  clearLabel: () => void;
  start: (event: PointerEvent<HTMLDivElement>) => void;
  update: (event: PointerEvent<HTMLDivElement>, final?: boolean) => void;
  stop: (event: PointerEvent<HTMLDivElement>) => void;
}

export function useBoardDrag({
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
      event.preventDefault(); // Keep the new text input focused.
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
      const next = selectionAt(action, point, bounds, final);

      if (next) {
        select(next);
      }

      return;
    }

    action.mark = extendMark(action.mark, point);

    if (final) {
      commit(action.mark);
    } else {
      setDraft(action.mark);
    }
  }

  function stop(event: PointerEvent<HTMLDivElement>): void {
    if (dragRef.current?.pointerId !== event.pointerId) {
      return;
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

export type { IBoardControls };
