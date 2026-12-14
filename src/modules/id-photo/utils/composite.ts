import {
  canvasBytes,
  getCanvasContext
} from "@/shared/utils/image";

/** 导出时在新画布上铺底色，保留原始透明人像供后续换色。 */
export default function composite(portrait: HTMLCanvasElement, color: string, format: "png" | "jpg"): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");

  canvas.width = portrait.width;
  canvas.height = portrait.height;
  const context = getCanvasContext(canvas);

  context.fillStyle = color;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(portrait, 0, 0);

  return canvasBytes(canvas, format);
}
