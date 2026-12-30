import {
  clamp
} from "../geometry";
import type {
  IRect
} from "../geometry";
import type IWatermark from "./IWatermark";

/**
 * 预览和导出共用同一套原图坐标。图片保留透明通道，文字用固定字号测量后等比缩放。
 * @param context 目标画布的绘图上下文。
 * @param box 放置水印的选区边界。
 * @param mark 水印内容、相对位置和样式。
 * @returns {void} 无返回值。
 */
export default function paintWatermark(context: CanvasRenderingContext2D, box: IRect, mark: IWatermark): void {
  const {
    content, angle, size, opacity, position, tiled
  } = mark;

  if (!content || !box.width || !box.height) {
    return;
  }

  context.save();
  context.beginPath();
  context.rect(box.x, box.y, box.width, box.height);
  context.clip();
  context.translate(box.x, box.y);
  context.globalAlpha = opacity;
  context.font = "600 100px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = mark.color;
  context.strokeStyle = "#0005";
  context.lineWidth = 4;
  context.lineJoin = "round";

  const width = typeof content === "string" ? context.measureText(content).width + 10 : content.width;

  const height = typeof content === "string" ? 120 : content.height;

  const radians = angle * Math.PI / 180;

  const sin = Math.abs(Math.sin(radians));

  const cos = Math.abs(Math.cos(radians));

  // 用旋转后的外接矩形限制单枚水印，拖到四角也能完整显示。
  const rotatedWidth = width * cos + height * sin;

  const rotatedHeight = height * cos + width * sin;

  const scale = size * Math.min(box.width / rotatedWidth, box.height / rotatedHeight);

  const w = rotatedWidth * scale;

  const h = rotatedHeight * scale;

  function stamp(x: number, y: number): void {
    context.save();
    context.translate(x, y);
    context.rotate(radians);
    context.scale(scale, scale);

    if (typeof content === "string") {
      context.strokeText(content, 0, 0);
      context.fillText(content, 0, 0);
    } else {
      context.drawImage(content, -width / 2, -height / 2);
    }

    context.restore();
  }

  if (tiled) {

    // 以中心为锚点平铺，给超长截图限制每个方向的重复次数。
    const dx = Math.max(w * 1.35, box.width / 16);

    const dy = Math.max(h * 1.5, box.height / 16);

    const cols = Math.ceil(box.width / (2 * dx));

    const rows = Math.ceil(box.height / (2 * dy));

    for (let row = -rows; row <= rows; row++) {
      for (let col = -cols; col <= cols; col++) {
        stamp(box.width / 2 + col * dx, box.height / 2 + row * dy);
      }
    }
  } else {
    stamp(
        clamp(position.x * box.width, w / 2, box.width - w / 2),
        clamp(position.y * box.height, h / 2, box.height - h / 2)
    );
  }

  context.restore();
}
