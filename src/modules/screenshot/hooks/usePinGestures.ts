/**
 * 跟踪桌面贴图的指针拖动和窗口位置更新。
 */
import {
  useEffect
} from "react";
import type {
  RefObject
} from "react";

import type {
  IPoint
} from "@/shared/utils/geometry";

/**
 * 按全局指针位置和按下时的抓取点移动贴图，避免窗口位移导致拖动抖动。
 * @param ref 接收拖动事件的窗口根元素。
 * @returns {void} 无返回值。
 */
export default function usePinGestures(ref: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const root = ref.current;

    if (!root) {
      return;
    }

    let grab: (IPoint & { id: number }) | undefined;

    let moveFrame = 0;

    let pending: IPoint | undefined;

    /**
     * 从非控件区域开始拖动，记住窗口内的抓取点。
     * @param e 贴图上的指针按下事件。
     * @returns {void} 无返回值。
     */
    function start(e: PointerEvent): void {
      if (!root || e.button !== 0 || grab || (e.target instanceof Element && e.target.closest("button, input, textarea, [data-control]"))) {
        return;
      }

      grab = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY
      };
      root.setPointerCapture(e.pointerId);
      root.dataset.moving = "true";
    }

    /**
     * 将这一帧的最终位置提交给主进程。
     * @returns {void} 无返回值。
     */
    function flush(): void {
      if (pending) {
        window.deskHub.pin.move(pending.x, pending.y);
        pending = undefined;
      }

      moveFrame = 0;
    }

    /**
     * 根据屏幕坐标计算新位置，同一帧只移动一次。
     * @param e 正在拖动的指针事件。
     * @returns {void} 无返回值。
     */
    function move(e: PointerEvent): void {
      if (!grab) {
        return;
      }

      if (grab.id !== e.pointerId) {
        return;
      }

      pending = {
        x: Math.round(e.screenX - grab.x),
        y: Math.round(e.screenY - grab.y)
      };

      if (!moveFrame) {
        moveFrame = requestAnimationFrame(flush);
      }
    }

    /**
     * 提交最后一次移动并清理指针捕获状态。
     * @param e 松开、取消或丢失捕获的指针事件。
     * @returns {void} 无返回值。
     */
    function end(e: PointerEvent): void {
      if (!grab || grab.id !== e.pointerId || !root) {
        return;
      }

      if (e.type === "pointerup" && pending) {
        move(e);
      }

      cancelAnimationFrame(moveFrame);
      flush();
      grab = undefined;
      delete root.dataset.moving;
    }

    root.addEventListener("pointerdown", start);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", end);
    root.addEventListener("pointercancel", end);
    root.addEventListener("lostpointercapture", end);

    return () => {
      cancelAnimationFrame(moveFrame);
      root.removeEventListener("pointerdown", start);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", end);
      root.removeEventListener("pointercancel", end);
      root.removeEventListener("lostpointercapture", end);
    };
  }, [
    ref
  ]);
}
