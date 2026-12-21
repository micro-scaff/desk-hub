import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";

import type {
  IRect
} from "../geometry";
import type frameStyle from "./frameStyle";

/** 圆角只裁选区内容，边框、留白、阴影向外扩展。预览与导出使用同一个合成步骤。 */
export default function compose(
    source: HTMLCanvasElement,
    box: IRect,
    style: typeof frameStyle,
    preview?: number
): {
  canvas: HTMLCanvasElement;
  bounds: IRect;
} {
  const {
    border, shadow, margin
  } = style;

  const pad = border + margin + shadow * 3;

  const {
    width, height
  } = box;

  const radius = Math.min(style.radius, width / 2, height / 2);

  const bounds = {
    x: box.x - pad,
    y: box.y - pad,
    width: width + pad * 2,
    height: height + pad * 2
  };

  const scale = preview ? Math.min(1, preview / Math.max(bounds.width, bounds.height)) : 1;

  const canvas = createSurface(Math.ceil(bounds.width * scale), Math.ceil(bounds.height * scale));

  const ctx = getCanvasContext(canvas);

  ctx.scale(scale, scale);
  ctx.translate(pad, pad);

  function shape(edge: number): void {
    ctx.beginPath();
    ctx.roundRect(-edge, -edge, width + 2 * edge, height + 2 * edge, radius + edge);
  }

  if (border || shadow) {
    ctx.save();
    ctx.shadowColor = `${style.shadowColor}66`;
    ctx.shadowOffsetY = (shadow * scale) / 2;
    ctx.shadowBlur = shadow * scale;
    ctx.fillStyle = style.color;
    shape(border);
    ctx.fill();
    ctx.restore();
    ctx.globalCompositeOperation = "destination-out";
    shape(0);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  shape(0);
  ctx.clip();
  ctx.drawImage(source, box.x, box.y, width, height, 0, 0, width, height);

  return {
    canvas,
    bounds
  };
}
