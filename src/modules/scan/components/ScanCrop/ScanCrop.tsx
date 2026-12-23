import type {
  ReactElement
} from "react";

import t from "@/i18";
import type {
  IAsset
} from "@/shared/utils/image";

import useScanFrame from "../../hooks/useScanFrame";
import toSourceOffset from "../../utils/toSourceOffset";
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
  original: boolean;
  disabled: boolean;
  change: (corners: TCorners) => void;
}

const labels = [
  "scan:topLeft",
  "scan:topRight",
  "scan:bottomRight",
  "scan:bottomLeft"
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

/**
 * 展示旋转后的原图，裁剪视图额外提供四角编辑。
 * @param props 图片、视图和裁剪设置
 * @returns 图片预览区域
 */
export default function ScanCrop(props: ICropProps): ReactElement {
  const {
    asset, options, original, disabled, change
  } = props;

  const corners = options.corners ?? fullCorners;

  const line = outline(corners, options.perspective);

  const {
    turns
  } = options;

  const {
    imageRef, frameRef
  } = useScanFrame(asset, turns % 2 === 1);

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
        className={styles.frame}
        style={{
          transform: `rotate(${turns * 90}deg)`
        }}>
        <img
          alt={t(original ? "scan:originalImage" : "scan:pageEdges")}
          ref={imageRef}
          draggable={false} />

        {!original && (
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
        )}

        {!original && corners.map(({
          x, y
        }, index) => {
          const label = t(labels[(index + turns) % 4]);

          return (
            <button
              key={labels[index]}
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
                  const offset = toSourceOffset(
                      (event.clientX - rect.left) / rect.width - 0.5,
                      (event.clientY - rect.top) / rect.height - 0.5,
                      turns
                  );

                  move(index, offset.x + 0.5, offset.y + 0.5);
                }
              }}
              onKeyDown={event => {
                const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");

                const dy = Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");

                if (dx || dy) {
                  event.preventDefault();
                  const step = event.shiftKey ? 10 : 1;

                  const offset = toSourceOffset(dx, dy, turns);

                  move(index, x + offset.x * step / asset.width, y + offset.y * step / asset.height);
                }
              }} />
          );
        })}
      </div>
    </div>
  );
}
