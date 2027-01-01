/**
 * 管理画板手势，仅首次单击需要等待本帧尚未返回的窗口边界。
 */
import {
  use,
  useRef,
  useState,
  useLayoutEffect
} from "react";
import type {
  PointerEvent
} from "react";

import type IRect from "@/shared/utils/geometry/IRect";

import type IBoardControls from "../types/IBoardControls";
import {
  createDraft
} from "../utils/drawing";
import type IShape from "../utils/drawing/IShape";
import {
  beginDrag,
  trackDrag
} from "../utils/drag";
import {
  imageBounds,
  toPoint
} from "../utils/geometry";
import type useWindowClick from "./useWindowClick";
import type IDragState from "./IDragState";
import CaptureContext from "../components/Overlay/CaptureContext";
import watchPointerEnd from "../utils/drag/watchPointerEnd";

interface IGesture {
  pointerId: number;
  tracker: ReturnType<typeof trackDrag>;
  dispose: () => void;
}

/**
 * 更新画板选区预览，结束手势时提交选区。
 * @param props 画板数据与选区操作。
 * @param append 追加折线节点。
 * @param pickWindow 本帧的窗口枚举尚未完成时，按原点击位置继续选窗。
 * @returns 手势状态及画板事件处理函数。
 */
export default function useBoardDrag(props: IBoardControls & { overlay: boolean }, append: (mark: IShape) => void, pickWindow: ReturnType<typeof useWindowClick>["pickWindow"]): IDragState {
  const {
    image, canvas, tool, ink, selection, select, commit, overlay
  } = props;

  const context = use(CaptureContext);

  const previewRef = useRef<HTMLCanvasElement>(null);

  const dragRef = useRef<IGesture | undefined>(undefined);

  const [
    box,
    setBox
  ] = useState<IRect>();

  const [
    label,
    setLabel
  ] = useState<IShape>();

  const [
    dragging,
    setDragging
  ] = useState(false);

  useLayoutEffect(() => {
    return () => {
      dragRef.current?.dispose();
      dragRef.current = undefined;
    };
  }, []);

  /**
   * 固定按下时的手势起点和可用的选窗结果。
   * @param event 画板收到的指针按下事件。
   * @returns {void} 无返回值。
   */
  function start(event: PointerEvent<HTMLDivElement>): void {
    if (event.button !== 0 || dragRef.current || !canvas.current || !previewRef.current || event.target instanceof HTMLInputElement) {
      return;
    }

    if (label) {
      event.currentTarget.querySelector("textarea")?.blur();

      return;
    }

    // 浮层坐标固定。主窗口可在手势期间滚动，按最新画布位置换算采样点。
    const bounds = imageBounds(image);

    const rect = canvas.current.getBoundingClientRect();

    const action = beginDrag({
      point: toPoint(event, rect, bounds),
      selection,
      windows: overlay ? context.windows : undefined,

      // 主窗口全图已经占满画布，无法再移动。允许直接拖出新框，保留手柄优先级。
      redraw: !overlay && tool === "select" && selection?.width === bounds.width && selection.height === bounds.height,
      direction: (event.target as HTMLElement).dataset.direction,
      tool,
      ink,
      color: ink.color,
      scale: bounds.width / rect.width
    });

    if (action.type === "paint" && action.mark.tool === "text") {
      event.preventDefault(); // 避免画布抢走新建文本框的焦点。

      return setLabel(action.mark);
    }

    if (action.type === "paint" && action.mark.tool === "polyline") {
      return append(action.mark);
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    const draft = createDraft(canvas.current, previewRef.current, rect, image);

    const tracker = trackDrag({
      action,
      ratio: context.ratio,
      recoverSelection: overlay && event.pointerType === "mouse",
      rect: overlay ? rect : () => {
        return canvas.current?.getBoundingClientRect() ?? rect;
      },
      bounds,
      select: box => {
        if (box && pickWindow && tool === "select" && action.type === "select" && !action.previous && !action.moved) {
          pickWindow(action.start, box);
        } else {
          select(box);
        }
      },
      commit,
      previewSelection: setBox,
      previewMark: draft.show
    });

    const unwatch = watchPointerEnd(event.currentTarget, event.pointerId, finish, event.pointerType);

    dragRef.current = {
      pointerId: event.pointerId,
      tracker,
      dispose: () => {
        unwatch();
        tracker.cancel();
        draft.dispose();
      }
    };
    setBox(overlay && action.type === "select" ? undefined : selection);
    setDragging(true);
  }

  function finish(event?: globalThis.PointerEvent): void {
    const drag = dragRef.current;

    if (!drag) {
      return;
    }

    dragRef.current = undefined;

    try {
      if (event) {
        drag.tracker.update(event, true);
      } else {
        drag.tracker.interrupt();
      }
    } finally {
      drag.dispose();
      setDragging(false);
    }
  }

  return {
    preview: previewRef,
    selection: dragging ? box : selection,
    label,
    dragging,
    setLabel,
    start,
    update: event => {
      const drag = dragRef.current;

      if (drag?.pointerId === event.pointerId) {
        drag.tracker.update(event.nativeEvent);
      }
    }
  };
}
