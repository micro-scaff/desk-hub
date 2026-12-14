import {
  getCanvasContext
} from "@/shared/utils/image";
import {
  paintWatermark
} from "@/shared/utils/watermark";

import {
  rectangle
} from "../geometry";
import type {
  IRect
} from "../geometry";
import type TAnnotation from "./TAnnotation";
import paintCover from "./paintCover";

/** 先缩小局部图像，再关闭平滑插值放大，得到边缘清晰的马赛克。 */
function pixelate(context: CanvasRenderingContext2D, box: IRect, size: number, source: HTMLCanvasElement): void {
  if (!box.width || !box.height) {
    return;
  }

  const mosaic = document.createElement("canvas");

  mosaic.width = Math.max(1, Math.round(box.width / size));
  mosaic.height = Math.max(1, Math.round(box.height / size));
  const {
    x, y, width, height
  } = box;

  getCanvasContext(mosaic).drawImage(source, x, y, width, height, 0, 0, mosaic.width, mosaic.height);
  context.save();

  // 半透明原图要先清空旧像素，避免缩放后的色块与原来细节叠加。
  context.clearRect(x, y, width, height);
  context.imageSmoothingEnabled = false;
  context.drawImage(mosaic, x, y, width, height);
  context.restore();
}

/** 按原图坐标重绘一条标注，供预览与历史回放共用。 */
export default function paint(context: CanvasRenderingContext2D, shape: TAnnotation, source = context.canvas): void {
  if (shape.tool === "watermark") {
    return paintWatermark(context, shape.bounds, shape.watermark);
  }

  const {
    points, lineWidth, color
  } = shape;

  const [
    start
  ] = points;

  const end = points[points.length - 1];

  const box = rectangle(start, end);

  if (typeof shape.tool === "object") {
    return paintCover(context, box, shape.tool.cover);
  }

  context.lineWidth = lineWidth;
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();

  switch (shape.tool) {
    case "rectangle": {
      context.strokeRect(box.x, box.y, box.width, box.height);

      break;
    }
    case "ellipse": {
      context.ellipse(box.x + box.width / 2, box.y + box.height / 2, box.width / 2, box.height / 2, 0, 0, 2 * Math.PI);
      context.stroke();

      break;
    }
    case "arrow": {
      const angle = Math.atan2(end.y - start.y, end.x - start.x);

      // 短箭头按线段长度收缩箭头两翼，避免越过起点。
      const length = Math.min(lineWidth * 5, Math.hypot(box.width, box.height) * 0.7);

      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);

      for (const edge of [
        angle - 0.5,
        angle + 0.5
      ]) {
        context.moveTo(end.x, end.y);
        context.lineTo(end.x - length * Math.cos(edge), end.y - length * Math.sin(edge));
      }

      context.stroke();

      break;
    }
    case "pen": {
      context.moveTo(start.x, start.y);

      for (const point of points) {
        context.lineTo(point.x, point.y);
      }

      context.stroke();

      break;
    }
    case "text": {
      context.textBaseline = "top";
      context.font = `500 ${lineWidth * 7}px system-ui, sans-serif`;
      context.fillText(shape.text ?? "", start.x, start.y);

      break;
    }
    case "mosaic": {
      pixelate(context, box, lineWidth * 4, source);

      break;
    }
    default: {
      break;
    }
  }
}
