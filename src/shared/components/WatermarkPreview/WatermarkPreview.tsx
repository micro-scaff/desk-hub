import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  JSX,
  PointerEvent,
  RefObject
} from "react";

import t from "@/i18";
import {
  getCanvasContext
} from "@/shared/utils/image";

import {
  paintWatermark
} from "../../utils/watermark";
import type {
  IWatermark
} from "../../utils/watermark";
import {
  clamp
} from "../../utils/geometry";
import type {
  IPoint,
  IRect
} from "../../utils/geometry";
import styles from "./WatermarkPreview.module.css";

interface IPreviewProps {
  canvas: RefObject<HTMLCanvasElement | null>;
  bounds: IRect;
  draft: IWatermark;
  move: (next: IPoint) => void;
}

/** 预览只取已标注画布的选区，取消弹窗时不会修改原图或撤销历史。 */
export default function WatermarkPreview({
  canvas, bounds, draft, move
}: IPreviewProps): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null);

  const {
    x, y, width, height
  } = bounds;

  const ratio = Math.min(960 / width, 720 / height);

  const movable = Boolean(draft.content) && !draft.tiled;

  const {
    position
  } = draft;

  useLayoutEffect(() => {
    const preview = ref.current;

    if (!preview || !canvas.current) {
      return;
    }

    const context = getCanvasContext(preview);

    context.setTransform(preview.width / width, 0, 0, preview.height / height, 0, 0);
    context.clearRect(0, 0, width, height);
    context.drawImage(canvas.current, x, y, width, height, 0, 0, width, height);
    paintWatermark(context, {
      x: 0,
      y: 0,
      width,
      height
    }, draft);
  }, [
    canvas,
    x,
    y,
    width,
    height,
    draft
  ]);

  function place(event: PointerEvent<HTMLCanvasElement>): void {
    const rect = event.currentTarget.getBoundingClientRect();

    move({
      x: clamp((event.clientX - rect.left) / rect.width, 0, 1),
      y: clamp((event.clientY - rect.top) / rect.height, 0, 1)
    });
  }

  return (
    <div className={styles.preview}>
      <canvas
        ref={ref}
        aria-label={movable ? t("common:watermarkPreviewHorizontalVerticalUseArrowKeysTo", {
          value1: String(Math.round(position.x * 100)),
          value2: String(Math.round(position.y * 100))
        }) : t("common:watermarkPreview")}
        tabIndex={movable ? 0 : undefined}
        width={Math.max(1, Math.round(width * ratio))}
        height={Math.max(1, Math.round(height * ratio))}
        data-movable={movable}
        onKeyDown={event => {
          if (!movable || event.metaKey || event.ctrlKey || event.altKey) {
            return;
          }

          const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");

          const dy = Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");

          if (!dx && !dy) {
            return;
          }

          event.preventDefault();
          event.stopPropagation();

          const step = event.shiftKey ? 10 : 1;

          move({
            x: clamp(position.x + dx * step / width, 0, 1),
            y: clamp(position.y + dy * step / height, 0, 1)
          });
        }}
        onPointerDown={event => {
          if (event.button !== 0 || !movable) {
            return;
          }

          event.currentTarget.setPointerCapture(event.pointerId);
          place(event);
        }}
        onPointerMove={event => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            place(event);
          }
        }} />
    </div>
  );
}
