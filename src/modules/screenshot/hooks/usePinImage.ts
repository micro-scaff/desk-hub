import {
  useEffect,
  useState
} from "react";
import type {
  CSSProperties,
  RefObject
} from "react";

import type IPinState from "../types/IPinState";
import samplePin from "../utils/pin/samplePin";

/** 临时缩略只平移并遮挡窗口中的图片；导出用主进程保留的完整成图。 */
export default function usePinImage(ref: RefObject<HTMLImageElement | null>, state?: IPinState, editing = false): CSSProperties {
  const [
    viewport,
    setViewport
  ] = useState({
    width: window.innerWidth,
    height: window.innerHeight
  });

  const pass = state?.background === "pass" && !editing && !state.card;

  useEffect(() => {
    const resize = (): void => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };

    const observer = new ResizeObserver(resize);

    observer.observe(document.documentElement);

    return () => {
      observer.disconnect();
    };
  }, []);
  useEffect(() => {
    if (!pass) {
      return;
    }

    let active = false;

    function pointer(event: MouseEvent): void {
      const image = ref.current;

      if (!image || event.buttons) {
        return;
      }

      const overButton = event.target instanceof Element && event.target.closest("[role=\"toolbar\"]");

      const color = samplePin(image, event.clientX, event.clientY);

      const ignore = !overButton && (!color || color.endsWith("00"));

      if (active !== ignore) {
        window.deskHub.pin.passthrough(ignore);
        active = ignore;
      }
    }

    window.addEventListener("mousemove", pointer);

    return () => {
      window.removeEventListener("mousemove", pointer);
      window.deskHub.pin.passthrough(false);
    };
  }, [
    ref,
    pass,
    state?.revision
  ]);

  if (!state) {
    return {};
  }

  const box = state.region ?? {
    x: 0,
    y: 0,
    width: state.width,
    height: state.height
  };

  const w = viewport.width;

  const h = viewport.height;

  const scale = Math.min(w / box.width, h / box.height);

  const sx = state.stretch ? w / box.width : scale;

  const sy = state.stretch ? h / box.height : scale;

  return {
    clipPath: state.region ? `inset(${box.y * sy}px ${(state.width - box.x - box.width) * sx}px ${(state.height - box.y - box.height) * sy}px ${box.x * sx}px)` : undefined,
    width: state.width * sx,
    height: state.height * sy,
    left: (w - box.width * sx) / 2 - box.x * sx,
    top: (h - box.height * sy) / 2 - box.y * sy
  };
}
