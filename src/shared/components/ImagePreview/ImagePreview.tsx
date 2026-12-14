import {
  useEffect,
  useRef
} from "react";
import type {
  ReactElement
} from "react";

import css from "./ImagePreview.module.css";

interface IPreviewProps {
  source: Blob;
  alt: string;
  zoom: boolean;
  background?: string;
  onToggleZoom?: () => void;
}

export default function ImagePreview({
  source, alt, zoom, background, onToggleZoom
}: IPreviewProps): ReactElement {
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = imageRef.current;

    if (!image) {
      return;
    }

    // 只有换图和卸载才需要释放地址，缩放和切换背景时可复用当前图片。
    const url = URL.createObjectURL(source);

    image.src = url;

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [
    source
  ]);

  const image = (
    <img
      ref={imageRef}
      alt={alt}
      style={{
        background
      }} />
  );

  if (!onToggleZoom) {
    return (
      <div
        className={css.preview}
        data-zoom={zoom}>
        {image}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={css.preview}
      data-zoom={zoom}
      onClick={onToggleZoom}
      title={zoom ? "适应窗口" : "查看原图"}
      style={{
        cursor: zoom ? "zoom-out" : "zoom-in"
      }}>
      {image}
    </button>
  );
}
