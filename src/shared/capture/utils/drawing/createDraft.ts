import {
  getCanvasContext
} from "@/shared/utils/image";

import type IShape from "./IShape";
import paint from "./paint";

interface IDraft {
  show: (mark: IShape) => void;
  dispose: () => void;
}

/**
 * 创建拖动期间的预览层，按显示尺寸缩小绘制，提交前保留原图像素。
 * @param source 包含已提交标注的原尺寸画布。
 * @param layer 承载当前手势预览的临时画布。
 * @param rect 画布在页面中的显示矩形。
 * @param base 橡皮擦预览时用于恢复像素的原始底图。
 * @returns 绘制当前草稿与释放预览层的操作。
 */
export default function createDraft(source: HTMLCanvasElement, layer: HTMLCanvasElement, rect: DOMRect, base?: CanvasImageSource): IDraft {
  const {
    width, height
  } = source;

  const ratio = window.devicePixelRatio || 1;

  const scale = Math.min(
      1,
      (rect.width * ratio) / width,
      (rect.height * ratio) / height,
      Math.sqrt(4_000_000 / (width * height)),
      4096 / Math.max(width, height)
  );

  let context: CanvasRenderingContext2D | undefined;

  let lastPoint = 0;

  function show(mark: IShape): void {
    const {
      tool, points
    } = mark;

    if (!context) {
      layer.width = Math.max(1, Math.round(width * scale));
      layer.height = Math.max(1, Math.round(height * scale));
      context = getCanvasContext(layer);
      context.scale(layer.width / width, layer.height / height);
    }

    if (tool === "pen" && (!mark.dash || mark.dash === "solid") && (mark.opacity ?? 1) === 1) {
      if (points.length > lastPoint + 1) {
        paint(context, {
          ...mark,
          points: points.slice(lastPoint)
        });
        lastPoint = points.length - 1;
      }

      return;
    }

    context.clearRect(0, 0, width, height);

    if (typeof tool === "string" && [
      "mosaic",
      "blur",
      "lens",
      "eraser"
    ].includes(tool)) {
      context.drawImage(source, 0, 0);
      source.style.visibility = "hidden";
    }

    paint(context, mark, source, base);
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
