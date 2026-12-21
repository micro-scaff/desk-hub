import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  ReactElement
} from "react";

import styles from "./CanvasPreview.module.css";

interface ICanvasProps {
  canvas: HTMLCanvasElement;
  label: string;
  zoom?: boolean;
  transparent?: boolean;
}

/** 直接挂载处理结果，预览与导出读取同一张画布，避免大图重复编码。 */
export default function CanvasPreview({
  canvas, label, zoom, transparent
}: ICanvasProps): ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;

    container?.replaceChildren(canvas);

    return () => {
      canvas.remove();
    };
  }, [
    canvas
  ]);

  return (
    <div
      className={styles.preview}
      ref={containerRef}
      role="img"
      tabIndex={zoom ? 0 : undefined}
      aria-label={label}
      data-zoom={zoom}
      data-transparent={transparent} />
  );
}
