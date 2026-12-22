import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  ReactElement
} from "react";

import t from "@/i18";
import type {
  IAsset
} from "@/shared/utils/image";

import fullCorners from "../../utils/fullCorners";
import type {
  IScanOptions,
  TCorners
} from "../../types";
import moveScanCorner from "../../utils/moveScanCorner";
import styles from "./ScanCrop.module.css";

interface ICropProps {
  asset: IAsset;
  options: IScanOptions;
  disabled: boolean;
  change: (corners: TCorners) => void;
}

const labels = [
  "左上角",
  "右上角",
  "右下角",
  "左下角"
];

function outline(corners: TCorners, perspective: boolean): string {
  if (perspective) {
    return corners.map(({
      x, y
    }) => {
      return `${x},${y}`;
    }).join(" ");
  }

  const xs = corners.map(point => {
    return point.x;
  });

  const ys = corners.map(point => {
    return point.y;
  });

  const left = Math.min(...xs);

  const right = Math.max(...xs);

  const top = Math.min(...ys);

  const bottom = Math.max(...ys);

  return `${left},${top} ${right},${top} ${right},${bottom} ${left},${bottom}`;
}

export default function ScanCrop({
  asset, options, disabled, change
}: ICropProps): ReactElement {
  const corners = options.corners ?? fullCorners;

  const line = outline(corners, options.perspective);

  const imageRef = useRef<HTMLImageElement>(null);

  const frameRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const image = imageRef.current;

    const frame = frameRef.current;

    if (!image || !frame?.parentElement) {
      return;
    }

    const url = URL.createObjectURL(asset.blob);

    image.src = url;

    // 图像与覆盖层共用同一坐标系，调整窗口尺寸时同步缩放。
    const observer = new ResizeObserver(([
      entry
    ]) => {
      const {
        width, height
      } = entry.contentRect;

      const scale = Math.min(width / asset.width, height / asset.height);

      frame.style.width = `${asset.width * scale}px`;
      frame.style.height = `${asset.height * scale}px`;
    });

    observer.observe(frame.parentElement);

    return () => {
      URL.revokeObjectURL(url);
      observer.disconnect();
    };
  }, [
    asset
  ]);

  function move(index: number, x: number, y: number): void {
    const next = moveScanCorner(corners, index, x, y);

    if (next !== corners) {
      change(next);
    }
  }

  return (
    <div className={styles.stage}>
      <div
        ref={frameRef}
        className={styles.frame}>
        <img
          alt={t("scan:pageEdges")}
          ref={imageRef}
          draggable={false} />

        <svg
          viewBox="0 0 1 1"
          preserveAspectRatio="none"
          aria-hidden>
          <path
            d={`M0 0H1V1H0Z M${line}Z`}
            fill="#0008"
            fillRule="evenodd" />

          <polygon
            points={line}
            fill="none"
            stroke="currentColor"
            vectorEffect="non-scaling-stroke"
            strokeWidth={2} />
        </svg>

        {corners.map(({
          x, y
        }, index) => {
          const label = labels[index];

          return (
            <button
              key={label}
              aria-label={label}
              title={t("scan:dragOrUseArrowKeysToFineTune", {
                value1: String(label)
              })}
              disabled={disabled}
              style={{
                left: `${100 * x}%`,
                top: `${100 * y}%`
              }}
              onPointerDown={event => {
                if (event.button === 0) {
                  event.currentTarget.setPointerCapture(event.pointerId);
                }
              }}
              onPointerMove={event => {
                const rect = frameRef.current?.getBoundingClientRect();

                if (rect && event.currentTarget.hasPointerCapture(event.pointerId)) {
                  move(index, (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
                }
              }}
              onKeyDown={event => {
                const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");

                const dy = Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");

                if (dx || dy) {
                  event.preventDefault();
                  const step = event.shiftKey ? 10 : 1;

                  move(index, x + dx * step / asset.width, y + dy * step / asset.height);
                }
              }} />
          );
        })}
      </div>
    </div>
  );
}
