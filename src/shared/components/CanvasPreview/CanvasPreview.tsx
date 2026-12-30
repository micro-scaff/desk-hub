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

/**
 * 直接挂载处理结果，预览与导出读取同一张画布，避免大图重复编码。
 * @param props 结果画布的显示选项。
 * @param props.canvas 待预览的处理结果。
 * @param props.label 预览区域的无障碍名称。
 * @param props.zoom 是否按原始像素显示。
 * @param props.transparent 是否显示透明背景网格。
 * @returns 承载结果画布的预览区。
 */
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
