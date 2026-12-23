import {
  useLayoutEffect,
  useRef
} from "react";

import type {
  IAsset
} from "@/shared/utils/image";

interface IScanFrame {
  imageRef: React.RefObject<HTMLImageElement | null>;
  frameRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * 让原图和裁剪层在旋转后完整适配预览区域。
 * @param asset 当前图片
 * @param swapped 是否交换横纵方向
 * @returns 图片和裁剪容器的引用
 */
export default function useScanFrame(asset: IAsset, swapped: boolean): IScanFrame {
  const imageRef = useRef<HTMLImageElement>(null);

  const frameRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const image = imageRef.current;

    if (!image) {
      return;
    }

    const url = URL.createObjectURL(asset.blob);

    image.src = url;

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [
    asset
  ]);

  useLayoutEffect(() => {
    const frame = frameRef.current;

    if (!frame?.parentElement) {
      return;
    }

    // 图像与覆盖层共用同一坐标系，调整窗口尺寸时同步缩放。
    const observer = new ResizeObserver(([
      entry
    ]) => {
      const {
        width, height
      } = entry.contentRect;

      const scale = swapped
        ? Math.min(height / asset.width, width / asset.height)
        : Math.min(width / asset.width, height / asset.height);

      frame.style.width = `${asset.width * scale}px`;
      frame.style.height = `${asset.height * scale}px`;
    });

    observer.observe(frame.parentElement);

    return () => {
      observer.disconnect();
    };
  }, [
    asset,
    swapped
  ]);

  return {
    imageRef,
    frameRef
  };
}
