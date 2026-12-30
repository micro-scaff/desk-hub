import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";

import type {
  IRect
} from "../geometry";
import type frameStyle from "./frameStyle";

/**
 * 按选区合成截图，圆角裁剪内容，边框、留白和阴影向外扩展。
 * @param source 已绘制标注的原尺寸画布。
 * @param box 待输出的原图选区。
 * @param style 圆角、边框、留白和阴影设置。
 * @param preview 预览图长边的最大像素数，省略时按原尺寸输出。
 * @returns 合成后的画布及缩放前包含外边距的原图坐标范围。
 */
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
