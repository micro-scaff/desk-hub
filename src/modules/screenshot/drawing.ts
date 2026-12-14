import {
  getCanvasContext
} from "@/shared/image/input";

function pixelate(context: CanvasRenderingContext2D, box: IRect, size: number): void {
  if (!box.width || !box.height) {
    return;
  }

  const mosaic = document.createElement("canvas");

  mosaic.width = Math.max(1, Math.round(box.width / size));
  mosaic.height = Math.max(1, Math.round(box.height / size));
  const {
    x, y, width, height
  } = box;

  getCanvasContext(mosaic).drawImage(context.canvas, x, y, width, height, 0, 0, mosaic.width, mosaic.height);
  context.save();
  context.imageSmoothingEnabled = false;
  context.drawImage(mosaic, x, y, width, height);
  context.restore();
}

export interface IPoint {
  x: number;
  y: number;
}

export interface IRect extends IPoint {
  width: number;
  height: number;
}

export type TDrawingTool = "select" | "rectangle" | "ellipse" | "arrow" | "pen" | "text" | "mosaic";
export interface IShape {
  tool: Exclude<TDrawingTool, "select">;
  points: IPoint[];
  color: string;
  lineWidth: number;
  text?: string;
}

export function rectangle(a: IPoint, b: IPoint): IRect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y)
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function resize(box: IRect, direction: string, point: IPoint): IRect {
  const {
    x, y, width, height
  } = box;

  const left = direction.includes("w") ? point.x : x;

  const top = direction.includes("n") ? point.y : y;

  const right = direction.includes("e") ? point.x : x + width;

  const bottom = direction.includes("s") ? point.y : y + height;

  return rectangle({
    x: left,
    y: top
  }, {
    x: right,
    y: bottom
  });
}

export function paint(context: CanvasRenderingContext2D, shape: IShape): void {
  const {
    points, lineWidth, color
  } = shape;

  const [
    start
  ] = points;

  const end = points[points.length - 1];

  const box = rectangle(start, end);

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
      pixelate(context, box, lineWidth * 4);

      break;
    }

    // No default
  }
}

export function cropImage(canvas: HTMLCanvasElement, selection: IRect): Promise<Blob> {
  const {
    x, y, width, height
  } = selection;

  const output = document.createElement("canvas");

  output.width = width;
  output.height = height;
  getCanvasContext(output).drawImage(canvas, x, y, width, height, 0, 0, width, height);

  return new Promise((resolve, reject) => {
    output.toBlob(blob => {
      return (blob ? resolve(blob) : reject(new Error("无法导出图片，请缩小选区。")));
    }, "image/png");
  });
}
