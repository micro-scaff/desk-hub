import type {
  ISubtitleStyle
} from "../../types";

/**
 * 使用隔离上下文中的画布按原片大小排版字幕，复用系统字体与中文回退。
 * @param text 当前画面的全部文本。
 * @param style 与预览共用的外观和定位。
 * @param width 视频宽度。
 * @param height 视频高度。
 * @returns 仅含字幕的透明 PNG 数据地址。
 */
export default function paintCaptions(text: string, style: ISubtitleStyle, width: number, height: number): string {
  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("无法创建字幕画布。");
  }

  if (text) {
    const k = height / 1080;

    const size = Math.max(1, Math.min(style.size, 144) * k);

    ctx.font = `${size}px "${style.font.replaceAll("\"", "")}", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2 * Math.min(style.stroke, 8) * k;
    const wrap = width * 0.96 - size / 2;

    let box = 0;

    const lines: string[] = [];

    for (const row of text.split("\n")) {
      let line = "";

      for (const char of row) {
        if (ctx.measureText(line + char).width > wrap && line) {
          lines.push(line);
          line = "";
        }

        line += char;
        box = Math.max(box, ctx.measureText(line).width);
      }

      lines.push(line);
    }

    const x = width * style.x;

    const y = height * style.y;

    const h = (lines.length * 1.3 + 0.16) * size;

    ctx.globalAlpha = style.opacity;
    ctx.fillStyle = style.background;
    ctx.fillRect(x - box / 2 - size / 4, y - h / 2, box + size / 2, h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = style.outline;
    ctx.fillStyle = style.color;

    for (const [
      index,
      line
    ] of lines.entries()) {
      const rowY = y + (index - (lines.length - 1) / 2) * 1.3 * size;

      if (style.stroke > 0) {
        ctx.strokeText(line, x, rowY);
      }

      ctx.fillText(line, x, rowY);
    }
  }

  return canvas.toDataURL("image/png");
}
