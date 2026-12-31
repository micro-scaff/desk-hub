import type {
  IOptions
} from "../types";

/**
 * 合成按比例缩放的图片、文字及本地时间水印，可组合启用。
 * @param ctx 输出画布。
 * @param options 水印内容及位置。
 * @param image 已解码的本地图片。
 * @returns {void} 未启用的水印直接跳过。
 */
export default function drawWatermark(ctx: CanvasRenderingContext2D, options: IOptions, image?: HTMLImageElement): void {
  const {
    watermark, watermarkTime, watermarkBox: box
  } = options;

  const {
    width, height
  } = ctx.canvas;

  const w = box.width * width;

  const h = box.height * height;

  if (w <= 0 || h <= 0 || !image && !watermark && !watermarkTime) {
    return;
  }

  const x = box.x * width;

  const y = box.y * height;

  const text = watermarkTime ? `${watermark} ${new Date().toLocaleString()}`.trim() : watermark;

  ctx.save();
  ctx.globalAlpha = 0.86;
  const size = Math.min(23 * height / 720, h * (image ? 0.3 : 0.75));

  if (image) {
    const scale = Math.min(w / image.naturalWidth, (text ? h - size * 1.4 : h) / image.naturalHeight);

    const dw = image.naturalWidth * scale;

    ctx.drawImage(image, x + (w - dw) / 2, y, dw, image.naturalHeight * scale);
  }

  if (text) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${size}px system-ui, sans-serif`;
    ctx.fillStyle = "white";
    ctx.strokeStyle = "rgba(0,0,0,.72)";
    ctx.lineWidth = Math.max(1, size / 8);
    ctx.lineJoin = "round";
    const cy = y + (image ? h - size * 0.65 : h / 2);

    ctx.strokeText(text, x + w / 2, cy, w);
    ctx.fillText(text, x + w / 2, cy, w);
  }

  ctx.restore();
}
