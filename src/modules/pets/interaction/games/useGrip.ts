/**
 * 玩具拖动共用指针捕获，按下前和释放后都保留桌面空白区穿透。
 */
import {
  useEffect,
  useEffectEvent,
  useRef
} from "react";
import type {
  ButtonHTMLAttributes
} from "react";

import type {
  IPoint
} from "@/shared/utils/geometry";

interface IGrip {
  button: HTMLButtonElement;
  id: number;
  start: IPoint;
  moved: boolean;
}

interface IOptions {
  move: (offset: IPoint) => void;
  release: (offset?: IPoint) => void;
  cancel: () => void;
}

/**
 * 仅追踪从玩具按钮开始的主键拖动，短按或键盘激活时使用简易操作。
 * @param options 按下后位移、释放与取消的处理方法。
 * @returns 绑定到玩具按钮的事件属性。
 */
export default function useGrip(options: IOptions): ButtonHTMLAttributes<HTMLButtonElement> {
  const gripRef = useRef<IGrip>(null);

  /**
   * 清除活动标记，再释放指针以免重复结算。
   * @returns 本次持有的玩具，没有时为空。
   */
  function clear(): IGrip | null {
    const held = gripRef.current;

    if (held) {
      gripRef.current = null;
      delete held.button.dataset.petGrab;

      if (held.button.hasPointerCapture(held.id)) {
        held.button.releasePointerCapture(held.id);
      }
    }

    return held;
  }

  const reset = useEffectEvent(options.cancel);

  useEffect(() => {

    /**
     * 仅在当前玩具确实被拖动时重置外观。
     * @returns {void} 无返回值。
     */
    const cancel = (): void => {
      if (clear()) {
        reset();
      }
    };

    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);

    return () => {
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
      clear();
    };
  }, []);

  return {
    onPointerDown(event) {
      if (gripRef.current || event.button !== 0 || !event.isPrimary) {
        return;
      }

      event.preventDefault();
      const button = event.currentTarget;

      button.setPointerCapture(event.pointerId);
      button.dataset.petGrab = "true";
      gripRef.current = {
        button,
        id: event.pointerId,
        start: {
          x: event.clientX,
          y: event.clientY
        },
        moved: false
      };
    },
    onPointerMove(event) {
      const held = gripRef.current;

      if (held?.id !== event.pointerId) {
        return;
      }

      const x = event.clientX - held.start.x;

      const y = event.clientY - held.start.y;

      if (held.moved || Math.hypot(x, y) >= 3) {
        held.moved = true;
        options.move({
          x,
          y
        });
      }
    },
    onPointerUp(event) {
      const held = gripRef.current;

      if (held?.id === event.pointerId) {
        const x = event.clientX - held.start.x;

        const y = event.clientY - held.start.y;

        clear();
        options.release(held.moved || Math.hypot(x, y) >= 3 ? {
          x,
          y
        } : undefined);
      }
    },
    onPointerCancel(event) {
      if (gripRef.current?.id === event.pointerId && clear()) {
        options.cancel();
      }
    },
    onLostPointerCapture(event) {
      if (gripRef.current?.id === event.pointerId && clear()) {
        options.cancel();
      }
    },
    onClick(event) {
      if (event.detail === 0) {
        options.release();
      }
    }
  };
}
