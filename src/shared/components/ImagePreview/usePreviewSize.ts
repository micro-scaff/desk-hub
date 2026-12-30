import {
  useLayoutEffect
} from "react";
import type {
  RefObject
} from "react";

/**
 * 按显示方向适配原图，原始大小模式保留完整滚动范围。
 * @param ref 图片引用
 * @param zoom 是否使用原始像素
 * @param swapped 是否交换宽高
 * @returns {void} 无返回值。
 */
export default function usePreviewSize(ref: RefObject<HTMLImageElement | null>, zoom: boolean, swapped: boolean): void {
  useLayoutEffect(() => {
    const image = ref.current;

    const frame = image?.parentElement;

    const viewport = frame?.parentElement;

    if (!image || !frame || !viewport) {
      return;
    }

    function fit(): void {
      if (!image?.naturalWidth || !frame || !viewport) {
        return;
      }

      const width = swapped ? image.naturalHeight : image.naturalWidth;

      const height = swapped ? image.naturalWidth : image.naturalHeight;

      const scale = zoom ? 1 : Math.min(1, viewport.clientWidth / width, viewport.clientHeight / height);

      frame.style.width = `${width * scale}px`;
      frame.style.height = `${height * scale}px`;
      image.style.width = `${image.naturalWidth * scale}px`;
      image.style.height = `${image.naturalHeight * scale}px`;
    }

    const observer = new ResizeObserver(fit);

    observer.observe(viewport);
    image.addEventListener("load", fit);
    fit();

    return () => {
      observer.disconnect();
      image.removeEventListener("load", fit);
    };
  }, [
    ref,
    swapped,
    zoom
  ]);
}
