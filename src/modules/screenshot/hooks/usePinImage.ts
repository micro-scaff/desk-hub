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

/**
 * 计算贴图在窗口中的显示范围，局部预览只改变图片位置和遮挡区域。
 * @param ref 用于测量和定位的图片引用。
 * @param state 主进程提供的窗口与局部预览信息。
 * @param editing 是否正在标注图片。
 * @returns 应用于图片元素的布局样式。
 */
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
