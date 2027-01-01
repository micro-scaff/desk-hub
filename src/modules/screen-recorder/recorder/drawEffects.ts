/**
 * 将标注和实时效果合成到当前视频帧。
 */
import type IRect from "@/shared/utils/geometry/IRect";

import type {
  IFrame,
  IOptions
} from "../types";

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, max: number): void {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const width = Math.min(max, ctx.measureText(text).width) + size;

  ctx.fillStyle = "rgba(14, 19, 28, 0.8)";
  ctx.fillRect(x - width / 2, y - size * 0.8, width, size * 1.6);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, x, y, max);
}

/**
 * 绘制相对于选区的指针、点击提示、快捷键以及用户指定要压入画面的实时字幕。
 * @param ctx 合成画布。
 * @param options 录制效果开关。
 * @param frame 本帧的指针和文字信息。
 * @param area 窗口缩放后去掉黑边的实际画面坐标。
 * @returns {void} 仅在当前帧的输出图层上绘制。
 */
export default function drawEffects(ctx: CanvasRenderingContext2D, options: IOptions, frame: IFrame, area: IRect): void {
  const {
    width, height
  } = ctx.canvas;

  const {
    pointer, shortcut, subtitle, overlay, draft
  } = frame;

  const scale = Math.min(width / 1280, height / 720);

  ctx.save();

  if (overlay?.width && overlay.height) {
    ctx.drawImage(overlay, area.x, area.y, area.width, area.height);
  }

  if (draft?.width && draft.height) {
    ctx.drawImage(draft, area.x, area.y, area.width, area.height);
  }

  if (pointer && pointer.x >= 0 && pointer.x <= 1 && pointer.y >= 0 && pointer.y <= 1) {
    const x = area.x + pointer.x * area.width;

    const y = area.y + pointer.y * area.height;

    if (options.highlight) {
      ctx.beginPath();
      ctx.arc(x, y, 20 * scale, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 221, 0, .38)";
      ctx.fill();
    }

    if (options.clicks && pointer.button) {
      ctx.beginPath();
      ctx.arc(x, y, 25 * scale, 0, Math.PI * 2);
      ctx.strokeStyle = pointer.button === "left" ? "#fa3949" : "#318aff";
      ctx.lineWidth = 4 * scale;
      ctx.stroke();
    }
  }

  if (options.keys && shortcut) {
    label(ctx, shortcut, width * 0.16, height * 0.93, 21 * scale, width * 0.26);
  }

  if (options.live && options.burnLive && subtitle) {
    const lines = subtitle.trim().split(/\r?\n/u).slice(-2);

    for (const [
      i,
      line
    ] of lines.entries()) {
      label(ctx, line, width / 2, height - (options.keys ? 110 : 70) * scale - (lines.length - i - 1) * 46 * scale, 27 * scale, width * 0.9);
    }
  }

  ctx.restore();
}
