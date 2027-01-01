/**
 * 将画板指针轨迹转换为选区或标注，协调预览和提交时机。
 */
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
  recoverSelection?: boolean;
  rect: DOMRect | (() => DOMRect);
  bounds: IRect;
  previewSelection: (box?: IRect) => void;
  previewMark: (mark: IShape) => void;
  select: (box?: IRect) => void;
  commit: (mark: IShape) => void;
}

interface ITracking {
  update: (event: PointerEvent, final?: boolean) => void;
  interrupt: () => void;
  cancel: () => void;
}

/**
 * 逐次采集拖动坐标，每帧最多绘制一次预览，松手时立即处理末点。
 * @param props 当前手势的初始信息、坐标范围和预览提交回调。
 * @param props.action 按下指针时确定的选区或绘图手势。
 * @param props.ratio 选区锁定的宽高比，省略时自由调整。
 * @param props.rect 画布在视口中的矩形，或每次采样时读取矩形的方法。
 * @param props.bounds 原图的像素边界。
 * @param props.previewSelection 显示尚未提交的选区。
 * @param props.previewMark 显示当前的标注草稿。
 * @param props.select 提交最终选区。
 * @param props.commit 提交已完成的标注。
 * @param props.recoverSelection 手势中断或松手坐标异常时是否采用最后一次有效选区。
 * @param clock 安排和取消预览重绘的动画帧接口，默认使用当前窗口。
 * @returns 接收指针更新、处理中断和取消待绘帧的操作。
 */
export default function trackDrag({
  action, ratio, rect, bounds, previewSelection, previewMark, select, commit, recoverSelection
}: IDragOptions, clock: Pick<Window, "requestAnimationFrame" | "cancelAnimationFrame"> = window): ITracking {
  let frame: number | undefined;

  let point: IPoint;

  let preview: IRect | undefined;

  function cancel(): void {
    if (frame === undefined) {
      return;
    }

    clock.cancelAnimationFrame(frame);
    frame = undefined;
  }

  // 扩展屏浮层可能丢失松手事件。已有选区使用最后一次有效采样，新选区须先显示有效预览。
  function recovery(): IRect | undefined {
    if (recoverSelection && action.type !== "paint" && point && (action.type !== "select" || preview)) {
      return selectionAt(action, point, bounds, false, ratio);
    }
  }

  function interrupt(): void {
    cancel();
    const box = recovery();

    if (box) {
      select(box);
    }
  }

  function draw(final = false, fallback?: IRect): void {
    if (action.type !== "paint") {
      const next = selectionAt(action, point, bounds, false, ratio);

      if (final) {

        // 已有选区的松手坐标若突然回到原位，采用松手前的有效位置。
        const returned = action.type !== "select" && next &&
          next.x === action.box.x && next.y === action.box.y && next.width === action.box.width && next.height === action.box.height;

        select((returned && fallback ? fallback : next) ?? fallback ?? selectionAt(action, point, bounds, true, ratio));
      } else {
        preview = next;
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

  /**
   * 将当前指针位置换算到原图，按工具类型施加几何约束。
   * @param event 指针位置采样。
   * @param viewport 画板在视口内的位置和尺寸。
   * @returns {void} 无返回值。
   */
  function sample(event: PointerEvent, viewport: DOMRect): void {
    point = toPoint(event, viewport, bounds, action.type === "paint" ? action.bounds : bounds);

    if (action.type === "paint") {
      point = constrainPoint(action.mark, point, action.bounds);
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

    if (action.type !== "paint" || isFreehand(action.mark)) {
      const samples = event.getCoalescedEvents?.() ?? [];

      for (const entry of samples) {
        sample(entry, viewport);
      }
    }

    // 松手事件的坐标可能跳回起点。记录最后一次有效移动，正常末点仍然优先。
    const fallback = final ? recovery() : undefined;

    sample(event, viewport);

    if (final) {
      cancel();
      draw(true, fallback);
    } else if (frame === undefined) {
      frame = clock.requestAnimationFrame(() => {
        frame = undefined;
        draw();
      });
    }
  }

  return {
    update,
    interrupt,
    cancel
  };
}
