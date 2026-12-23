import {
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type {
  RefObject
} from "react";

import type startRoaming from "./startRoaming";

/**
 * 指针移向菜单时保留安全间隙，提醒优先于悬停。
 * @param anchorRef 宠物容器。
 * @param controllerRef 漫游控制器。
 * @param enabled 是否展开菜单。
 * @param notice 是否接管提醒。
 * @param mode 漫游模式变化时重置。
 * @returns 菜单位置与元素引用。
 */
export default function useHover(
    anchorRef:RefObject<HTMLDivElement | null>, controllerRef:RefObject<ReturnType<typeof startRoaming> | undefined>,
    enabled:boolean, notice:boolean, mode:string
): { menuRef: RefObject<HTMLDivElement | null>;
point?: {left: number;
top: number;}; } {
  const menuRef = useRef<HTMLDivElement>(null);

  const [
    point,
    setPoint
  ] = useState<{left: number;
top: number;}>();

  useLayoutEffect(() => {
    let timer: number | undefined;

    const clear = (): void => {
      window.clearTimeout(timer);
      timer = undefined;
      setPoint(undefined);
    };

    const anchor = anchorRef.current;

    anchor?.addEventListener("pointerdown", clear);
    let dragging = false;

    const move = (event: MouseEvent):void => {
      dragging = event.buttons !== 0;

      if (dragging) {
        clear();
      }
    };

    window.addEventListener("mousemove", move);
    window.addEventListener("pointerup", move);
    window.addEventListener("pointercancel", move);

    const hover = (x:number, y:number): void => {
      if (document.querySelector("[data-pet-grab]")) {
        clear();

        return;
      }

      const rect = anchor?.getBoundingClientRect();

      if (!rect) {
        return;
      }

      const box = menuRef.current?.getBoundingClientRect();

      const over = document.elementFromPoint(x, y)?.closest("[data-pet-body]") === anchor;

      const near = box && x >= box.left - 8 && x <= box.right + 8 && y >= box.top - 12 && y <= box.bottom + 12;

      controllerRef.current?.hover(document.hidden || notice ? "hold" : Boolean(over || near));

      if (dragging || !enabled || notice || (!over && !near)) {
        clear();
      } else if (!box && timer === undefined) {
        timer = window.setTimeout(() => {
          setPoint({
            left: Math.max(6, Math.min(window.innerWidth - 182, rect.left + (rect.width - 176) / 2)),
            top: rect.top >= 60 ? rect.top - 54 : rect.bottom + 6
          });
        }, 500);
      }
    };

    const refresh = (): void => {
      controllerRef.current?.hover(document.hidden || notice ? "hold" : false);
      clear();
    };

    document.addEventListener("visibilitychange", refresh);
    controllerRef.current?.hover(document.hidden || notice ? "hold" : false);
    const off = window.deskHub.pets.onCursor(hover);

    return () => {
      clear();
      document.removeEventListener("visibilitychange", refresh);
      anchor?.removeEventListener("pointerdown", clear);
      window.removeEventListener("mousemove", move);
      window.removeEventListener("pointerup", move);
      window.removeEventListener("pointercancel", move);
      off();
    };
  }, [
    enabled,
    notice,
    mode,
    anchorRef,
    controllerRef
  ]);

  return {
    menuRef,
    point
  };
}
