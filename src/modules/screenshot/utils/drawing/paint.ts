import {
  paintWatermark
} from "@/shared/utils/watermark";

import type TAnnotation from "./TAnnotation";
import markBounds from "./markBounds";
import paintCover from "./paintCover";
import paintLabel from "./paintLabel";
import paintLine from "./paintLine";
import paintEffect from "./paintEffect";
import paintRegion from "./paintRegion";
import rotateCanvas from "./rotateCanvas";

/** 预览、撤销后的回放与最终导出均按原图坐标绘制。 */
export default function paint(context: CanvasRenderingContext2D, shape: TAnnotation, source = context.canvas, base?: CanvasImageSource): void {
  const box = markBounds(shape);

  context.save?.();

  try {
    rotateCanvas(context, box, shape.angle);

    if (shape.tool === "watermark") {
      return paintWatermark(context, box, shape.watermark);
    }

    if (typeof shape.tool === "object") {
      return paintCover(context, box, shape.tool.cover);
    }

    const {
      lineWidth, color
    } = shape;

    const {
      x, y, width, height
    } = box;

    context.lineWidth = lineWidth;
    context.strokeStyle = color;
    context.fillStyle = color;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.globalAlpha = shape.opacity ?? (shape.tool === "marker" ? 0.4 : 1);

    if (shape.dash === "dash") {
      context.setLineDash([
        4 * lineWidth,
        2.5 * lineWidth
      ]);
    } else if (shape.dash === "dot") {
      context.setLineDash([
        0.01,
        2.5 * lineWidth
      ]);
    }

    context.beginPath();

    switch (shape.tool) {
      case "rectangle": {
        context.strokeRect(x, y, width, height);

        break;
      }
      case "round": {
        context.roundRect(x, y, width, height, Math.min(width / 2, height / 2, (shape.radius ?? 12) * (shape.scale ?? 1)));
        context.stroke();

        break;
      }
      case "ellipse": {
        context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, 2 * Math.PI);
        context.stroke();

        break;
      }
      case "text":
      case "badge": {
        paintLabel(context, shape);

        break;
      }
      case "mosaic":
      case "blur":
      case "eraser":
      case "lens": {
        paintEffect(context, shape, box, source, base);

        break;
      }
      case "marker": {
        paintRegion(context, shape, box);
        context.fill();

        break;
      }
      default: {
        paintLine(context, shape);
      }
    }
  } finally {
    context.restore?.();
  }
}
