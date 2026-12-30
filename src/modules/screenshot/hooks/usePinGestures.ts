import {
  useEffect
} from "react";
import type {
  RefObject
} from "react";

import type {
  IPoint
} from "@/shared/utils/geometry";

import type {
  TPinCommand
} from "../types";

/**
 * 按全局指针位置和按下时的抓取点移动贴图，避免窗口位移导致拖动抖动。
 * @param ref 接收拖动和滚轮事件的窗口根元素。
 * @param run 执行贴图命令并接收可选的滚轮增量。
 * @returns {void} 无返回值。
 */
export default function usePinGestures(ref: RefObject<HTMLDivElement | null>, run: (action: TPinCommand, delta?: number) => Promise<void>): void {
  useEffect(() => {
    const root = ref.current;

    if (!root) {
      return;
    }

    let grab: (IPoint & { id: number }) | undefined;

    let moveFrame = 0;

    let pending: IPoint | undefined;

    let zoomFrame = 0;

    let zoom = 0;

    let opacity = 0;

    function start(e: PointerEvent): void {
      if (!root || e.button !== 0 || grab || (e.target instanceof Element && e.target.closest("button, input, textarea, [data-control]"))) {
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        void run("select");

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

    function flush(): void {
      if (pending) {
        window.deskHub.pin.move(pending.x, pending.y);
        pending = undefined;
      }

      moveFrame = 0;
    }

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

    function wheel(e: WheelEvent): void {
      if (e.target instanceof Element && e.target.closest("textarea, input, [data-control]")) {
        return;
      }

      e.preventDefault();

      if (grab) {
        return;
      }

      // Shift + 滚轮在部分系统上被转换成水平滚动。触控板的小步进在同一帧内合并。
      const dy = e.deltaY || (e.shiftKey ? e.deltaX : 0);

      const amount = -dy * (e.deltaMode === 0 ? 0.0015 : 0.04);

      if (e.shiftKey) {
        opacity += amount;
      } else {
        zoom += amount;
      }

      if (!zoomFrame) {
        zoomFrame = requestAnimationFrame(() => {
          if (zoom) {
            void run("zoom", zoom);
          }

          if (opacity) {
            void run("opacity", opacity);
          }

          zoom = 0;
          opacity = 0;
          zoomFrame = 0;
        });
      }
    }

    root.addEventListener("pointerdown", start);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", end);
    root.addEventListener("pointercancel", end);
    root.addEventListener("lostpointercapture", end);
    root.addEventListener("wheel", wheel, {
      passive: false
    });

    return () => {
      cancelAnimationFrame(zoomFrame);
      cancelAnimationFrame(moveFrame);
      root.removeEventListener("pointerdown", start);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", end);
      root.removeEventListener("pointercancel", end);
      root.removeEventListener("lostpointercapture", end);
      root.removeEventListener("wheel", wheel);
    };
  }, [
    ref,
    run
  ]);
}
