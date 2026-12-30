import {
  useEffect,
  useLayoutEffect,
  useRef
} from "react";
import type {
  ReactElement
} from "react";

import {
  ZoomIn,
  ZoomOut
} from "lucide-react";

import t from "@/i18";

import type {
  IPoint
} from "../../utils/geometry";
import usePreviewSize from "./usePreviewSize";
import css from "./ImagePreview.module.css";

interface IPreviewProps {
  turns?: number;
  source: Blob;
  alt: string;
  zoom: boolean;
  background?: string;
  onToggleZoom?: () => void;
}

/**
 * 按旋转方向和缩放模式预览本地图片。
 * @param props 图片预览配置。
 * @param props.source 待预览的图片文件数据。
 * @param props.alt 图片替代文本。
 * @param props.zoom 是否按原始像素显示。
 * @param props.turns 顺时针旋转的四分之一圈数。
 * @param props.background 可选的预览背景。
 * @param props.onToggleZoom 切换缩放模式的回调。
 * @returns 可缩放的图片预览区域。
 */
export default function ImagePreview({
  source, alt, zoom, turns = 0, background, onToggleZoom
}: IPreviewProps): ReactElement {
  const imageRef = useRef<HTMLImageElement>(null);

  const anchorRef = useRef<IPoint | undefined>(undefined);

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

  usePreviewSize(imageRef, zoom, turns % 2 === 1);

  // 放大后把点击位置移到视口中央，便于直接核对局部文字。
  useLayoutEffect(() => {
    const image = imageRef.current;

    const frame = image?.parentElement;

    const viewport = frame?.parentElement;

    const point = anchorRef.current;

    if (zoom && frame && viewport && point) {
      viewport.scrollLeft = frame.clientWidth * point.x - viewport.clientWidth / 2;
      viewport.scrollTop = frame.clientHeight * point.y - viewport.clientHeight / 2;
    }

    anchorRef.current = undefined;
  }, [
    zoom
  ]);

  const image = (
    <span className={css.frame}>
      <img
        ref={imageRef}
        alt={alt}
        style={{
          background,
          transform: `translate(-50%, -50%) rotate(${turns * 90}deg)`
        }} />
    </span>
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

  const action = zoom ? "适应窗口" : "查看原图";

  return (
    <>
      <div className={css.info}>
        <span title={alt}>
          {alt}
        </span>

        <small>
          {zoom ? <ZoomOut aria-hidden /> : <ZoomIn aria-hidden />}
          {t("common:clickImage")}
          {action}
        </small>
      </div>

      <button
        type="button"
        className={css.preview}
        data-zoom={zoom}
        onClick={event => {
          const {
            current
          } = imageRef;

          if (!zoom && current && event.target === current) {
            const rect = current.getBoundingClientRect();

            anchorRef.current = {
              x: (event.clientX - rect.left) / rect.width,
              y: (event.clientY - rect.top) / rect.height
            };
          }

          onToggleZoom();
        }}
        title={action}
        aria-label={`${action}，${alt}`}>
        {image}
      </button>
    </>
  );
}
