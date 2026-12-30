import {
  getCanvasContext
} from "@/shared/utils/image";

import type IShape from "./IShape";
import type {
  IRect
} from "../geometry";
import paintRegion from "./paintRegion";
import rotateCanvas from "./rotateCanvas";

/**
 * 在标注路径内应用马赛克、模糊、放大镜或橡皮擦效果。
 * @param context 接收特效结果的绘图上下文。
 * @param mark 包含工具、区域形状、旋转角和特效参数的标注。
 * @param box 标注旋转前的边界矩形。
 * @param source 已绘制下层标注的取样画布。
 * @param base 橡皮擦使用的原始底图，省略时保留擦除后的透明区域。
 * @returns {void} 仅更新特效覆盖范围内的画面。
 */
export default function paintEffect(
    context: CanvasRenderingContext2D,
    mark: IShape,
    box: IRect,
    source: HTMLCanvasElement,
    base?: CanvasImageSource
): void {
  if (!box.width || !box.height) {
    return;
  }

  const cx = box.x + box.width / 2;

  const cy = box.y + box.height / 2;

  const angle = ((mark.angle ?? 0) * Math.PI) / 180;

  const fullWidth = Math.ceil(Math.abs(box.width * Math.cos(angle)) + Math.abs(box.height * Math.sin(angle))) + 2;

  const fullHeight = Math.ceil(Math.abs(box.width * Math.sin(angle)) + Math.abs(box.height * Math.cos(angle))) + 2;

  const x = Math.max(0, Math.floor(cx - fullWidth / 2));

  const y = Math.max(0, Math.floor(cy - fullHeight / 2));

  const width = Math.min(source.width, Math.ceil(cx + fullWidth / 2)) - x;

  const height = Math.min(source.height, Math.ceil(cy + fullHeight / 2)) - y;

  if (width <= 0 || height <= 0) {
    return;
  }

  context.save();
  paintRegion(context, mark, box);
  context.clip();
  rotateCanvas(context, box, -(mark.angle ?? 0));

  if (mark.tool === "eraser") {
    context.clearRect(x, y, width, height);

    if (base) {
      context.drawImage(base, 0, 0);
    }

    context.restore();

    return;
  }

  // 不能先清空原画布再取样。临时位图只分配到特效区范围。
  const layer = document.createElement("canvas");

  const strength = Math.max(1, (mark.intensity ?? 10) * (mark.scale ?? 1));

  const factor = mark.tool === "mosaic" ? strength : 1;

  layer.width = Math.max(1, Math.round(width / factor));
  layer.height = Math.max(1, Math.round(height / factor));
  const temp = getCanvasContext(layer);

  if (mark.tool === "lens") {
    const zoom = mark.zoom ?? 2;

    temp.translate(cx - x, cy - y);
    temp.scale(zoom, zoom);
    temp.drawImage(source, -(mark.sample?.x ?? cx), -(mark.sample?.y ?? cy));
  } else if (mark.tool === "blur") {
    const blur = Math.min(strength, 200);

    const pad = Math.ceil(blur * 3);

    temp.filter = `blur(${blur}px)`;
    temp.drawImage(source, x - pad, y - pad, width + pad * 2, height + pad * 2, -pad, -pad, width + pad * 2, height + pad * 2);
  } else {
    temp.drawImage(source, x, y, width, height, 0, 0, layer.width, layer.height);
  }

  context.clearRect(x, y, width, height);
  context.imageSmoothingEnabled = mark.tool !== "mosaic";
  context.drawImage(layer, x, y, width, height);
  layer.width = 0;
  context.restore();

  if (mark.tool === "lens") {
    context.stroke();
  }
}
