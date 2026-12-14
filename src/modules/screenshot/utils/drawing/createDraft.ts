import {
  getCanvasContext
} from "@/shared/utils/image";

import {
  rectangle
} from "../geometry";
import type {
  IRect
} from "../geometry";
import type IShape from "./IShape";
import paint from "./paint";

interface IDraft {
  show: (mark: IShape) => void;
  dispose: () => void;
}

/** 只在拖动期间分配预览层，按屏幕尺寸限制内存。最终导出始终使用原分辨率的已提交画布。 */
export default function createDraft(source: HTMLCanvasElement, layer: HTMLCanvasElement, rect: DOMRect): IDraft {
  const {
    width, height
  } = source;

  const ratio = window.devicePixelRatio || 1;

  const scale = Math.min(1, (rect.width * ratio) / width, (rect.height * ratio) / height, Math.sqrt(4_000_000 / (width * height)), 4096 / Math.max(width, height));

  let context: CanvasRenderingContext2D | undefined;

  let lastPoint = 0;

  let previous: IRect | undefined;

  function show(mark: IShape): void {
    const {
      tool, points
    } = mark;

    if (!context) {
      layer.width = Math.max(1, Math.round(width * scale));
      layer.height = Math.max(1, Math.round(height * scale));
      context = getCanvasContext(layer);
      context.scale(layer.width / width, layer.height / height);

      // 半透明马赛克不能叠在清晰原图上。首帧临时接管显示，后续只恢复旧马赛克的区域。
      if (tool === "mosaic") {
        context.drawImage(source, 0, 0);
        source.style.visibility = "hidden";
      }
    }

    if (tool === "pen") {

      // 上一批最后一点与新轨迹相连，长笔迹不必逐帧从头重画。
      if (points.length > lastPoint + 1) {
        paint(context, {
          ...mark,
          points: points.slice(lastPoint)
        });
        lastPoint = points.length - 1;
      }

      return;
    }

    if (tool === "mosaic") {
      if (previous) {
        const {
          x, y, width: w, height: h
        } = previous;

        context.clearRect(x, y, w, h);
        context.drawImage(source, x, y, w, h, x, y, w, h);
      }

      previous = rectangle(points[0], points[points.length - 1]);
    } else {
      context.clearRect(0, 0, width, height);
    }

    paint(context, mark, source);
  }

  function dispose(): void {
    if (!context) {
      return;
    }

    source.style.visibility = "";
    layer.width = 0;
    layer.height = 0;
    context = undefined;
  }

  return {
    show,
    dispose
  };
}
