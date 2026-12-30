import type IShape from "./IShape";
import textMetrics from "./textMetrics";
import markBounds from "./markBounds";

/**
 * 绘制多行文字或序号圆标，根据圆标底色选择数字颜色。
 * @param context 已设置当前笔触样式的绘图上下文。
 * @param shape 带起点、字号和文字或编号的标注。
 * @returns {void} 将文字、背景或序号绘制到当前画布。
 */
export default function paintLabel(context: CanvasRenderingContext2D, shape: IShape): void {
  const [
    {
      x, y
    }
  ] = shape.points;

  const scale = shape.scale ?? 1;

  context.textBaseline = "middle";

  if (shape.tool === "badge") {
    context.arc(x, y, markBounds(shape).width / 2, 0, 2 * Math.PI);
    context.fill();
    context.font = `bold ${(shape.fontSize ?? 18) * scale}px system-ui, sans-serif`;
    context.textAlign = "center";
    const value = Number.parseInt(shape.color.slice(1), 16);

    const light = (value >> 16) * 0.299 + ((value >> 8) & 255) * 0.587 + (value & 255) * 0.114;

    context.fillStyle = light > 158 ? "#16171e" : "#ffffff";
    context.fillText(String(shape.counter ?? 1), x, y);

    return;
  }

  const {
    width, height, lines, font, lineHeight, padding
  } = textMetrics(shape);

  if (shape.backgroundOpacity) {
    context.save();
    context.fillStyle = shape.background ?? "#ffffff";
    context.globalAlpha *= shape.backgroundOpacity;
    context.fillRect(x, y, width, height);
    context.restore();
  }

  context.font = font;
  context.strokeStyle = shape.outline ?? "#ffffff";
  context.lineWidth = (shape.outlineWidth ?? 0) * scale;

  for (const [
    index,
    line
  ] of lines.entries()) {
    const top = y + padding + (index + 0.5) * lineHeight;

    if (shape.outlineWidth) {
      context.strokeText(line, x + padding, top);
    }

    context.fillText(line, x + padding, top);
  }
}
