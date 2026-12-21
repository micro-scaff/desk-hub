import type {
  IShape
} from "../drawing";
import type {
  IPoint,
  IRect
} from "../geometry";
import {
  toPoint
} from "../geometry";
import isFreehand from "../drawing/isFreehand";
import constrainPoint from "./constrainPoint";
import type TDrag from "./TDrag";
import extendMark from "./extendMark";
import selectionAt from "./selectionAt";

interface IDragOptions {
  action: TDrag;
  ratio?: number;
  rect: DOMRect | (() => DOMRect);
  bounds: IRect;
  previewSelection: (box?: IRect) => void;
  previewMark: (mark: IShape) => void;
  select: (box?: IRect) => void;
  commit: (mark: IShape) => void;
}

interface ITracking {
  update: (event: PointerEvent, final?: boolean) => void;
  cancel: () => void;
}

/** 采样与显示分开。移动期间每个屏幕刷新周期最多绘制一次，松手时同步处理最后一个坐标。 */
export default function trackDrag({
  action, ratio, rect, bounds, previewSelection, previewMark, select, commit
}: IDragOptions, clock: Pick<Window, "requestAnimationFrame" | "cancelAnimationFrame"> = window): ITracking {
  let frame: number | undefined;

  let point: IPoint;

  function cancel(): void {
    if (frame === undefined) {
      return;
    }

    clock.cancelAnimationFrame(frame);
    frame = undefined;
  }

  function draw(final = false): void {
    if (action.type !== "paint") {
      const next = selectionAt(action, point, bounds, final, ratio);

      if (final) {
        select(next);
      } else {
        previewSelection(next);
      }

      return;
    }

    const mark = isFreehand(action.mark) ? action.mark : extendMark(action.mark, point);

    if (!final) {
      previewMark(mark);

      return;
    }

    const [
      origin
    ] = mark.points;

    const mask = mark.tool === "mosaic" || mark.tool === "blur" || mark.tool === "lens" || ((mark.tool === "marker" || mark.tool === "eraser") && !isFreehand(mark)) || typeof mark.tool === "object";

    // 零面积的遮挡不产生历史记录，保留原有的重做栈。
    if (!mask || (origin.x !== point.x && origin.y !== point.y)) {
      commit(mark);
    }
  }

  function sample(event: PointerEvent, viewport: DOMRect): void {
    point = toPoint(event, viewport, bounds, action.type === "paint" ? action.bounds : bounds);

    if (action.type === "paint") {
      point = constrainPoint(action.mark, point, action.bounds, event.shiftKey);
    }

    if (action.type === "select" && (point.x !== action.start.x || point.y !== action.start.y)) {
      action.moved = true;
    }

    if (action.type === "paint" && isFreehand(action.mark)) {
      const {
        points
      } = action.mark;

      const last = points[points.length - 1];

      // 笔迹在提交前仅归本次手势持有，直接追加避免每个采样点都复制整个数组。
      if (last.x !== point.x || last.y !== point.y) {
        points.push(point);
      }
    }
  }

  function update(event: PointerEvent, final = false): void {
    const viewport = typeof rect === "function" ? rect() : rect;

    if ((action.type === "paint" && isFreehand(action.mark)) || action.type === "select") {
      const samples = event.getCoalescedEvents?.() ?? [];

      for (const entry of samples) {
        sample(entry, viewport);
      }
    }

    sample(event, viewport);

    if (final) {
      cancel();
      draw(true);
    } else if (frame === undefined) {
      frame = clock.requestAnimationFrame(() => {
        frame = undefined;
        draw();
      });
    }
  }

  return {
    update,
    cancel
  };
}
