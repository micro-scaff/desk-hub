/** 悬停菜单在鼠标停稳后显示，来回抚摸和抓取时让出手势。 */
import {
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type {
  RefObject
} from "react";

import bridge from "../../ipc/bridge";
import type startRoaming from "../roaming/startRoaming";
import onCursorHit from "../input/onCursorHit";

interface IMenuPoint {
  left: number;
  top: number;
  below: boolean;
}

interface IHover {
  menuRef: RefObject<HTMLDivElement | null>;
  point?: IMenuPoint;
}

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
    anchorRef: RefObject<HTMLDivElement | null>, controllerRef: RefObject<ReturnType<typeof startRoaming> | undefined>,
    enabled: boolean, notice: boolean, mode: string
): IHover {
  const menuRef = useRef<HTMLDivElement>(null);

  const [
    point,
    setPoint
  ] = useState<IMenuPoint>();

  useLayoutEffect(() => {
    let timer: number | undefined;

    let release: number | undefined;

    const clear = (): void => {
      window.clearTimeout(release);
      release = undefined;
      window.clearTimeout(timer);
      timer = undefined;
      setPoint(undefined);
    };

    const anchor = anchorRef.current;

    anchor?.addEventListener("pointerdown", clear);
    let dragging = false;

    const move = (event: MouseEvent): void => {
      dragging = event.buttons !== 0 && !(event.target instanceof Node && menuRef.current?.contains(event.target));

      if (dragging) {
        clear();
      }
    };

    window.addEventListener("mousemove", move);
    window.addEventListener("pointerup", move);
    window.addEventListener("pointercancel", move);

    let prior: Pick<IMenuPoint, "left" | "top"> | undefined;

    /**
     * 仅在准备展开菜单时测量宠物边界，多只宠物复用本轮命中结果。
     * @param x 指针横坐标。
     * @param y 指针纵坐标。
     * @param held 是否正在抓取宠物。
     * @param body 指针下的宠物元素。
     * @returns {void} 无返回值。
     */
    const hover = (x: number, y: number, held: boolean, body: Element | null): void => {
      if (held) {
        clear();

        return;
      }

      if (!anchor) {
        return;
      }

      const box = menuRef.current?.getBoundingClientRect();

      const over = body === anchor;

      const near = box && x >= box.left - 8 && x <= box.right + 8 && y >= box.top - 12 && y <= box.bottom + 12;

      controllerRef.current?.hover(document.hidden || notice ? "hold" : Boolean(over || near));

      if (!box && prior && Math.hypot(x - prior.left, y - prior.top) > 3) {
        clear();
      }

      prior = {
        left: x,
        top: y
      };

      if (box && !over && !near && !dragging && enabled && !notice) {
        release ??= window.setTimeout(clear, 200);

        return;
      }

      window.clearTimeout(release);
      release = undefined;

      if (dragging || !enabled || notice || (!over && !near)) {
        clear();
      } else if (!box && timer === undefined) {
        const rect = anchor.getBoundingClientRect();

        timer = window.setTimeout(() => {
          setPoint({
            left: Math.max(6, Math.min(window.innerWidth - 310, rect.left + (rect.width - 304) / 2)),
            top: rect.top >= 88 ? rect.top - 6 : rect.bottom + 6,
            below: rect.top < 88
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
    const off = onCursorHit(hover);

    const unwatch = bridge.pets.onPassive(clear);

    window.addEventListener("resize", clear);

    return () => {
      clear();
      document.removeEventListener("visibilitychange", refresh);
      anchor?.removeEventListener("pointerdown", clear);
      window.removeEventListener("mousemove", move);
      window.removeEventListener("pointerup", move);
      window.removeEventListener("pointercancel", move);
      unwatch();
      window.removeEventListener("resize", clear);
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
