import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";

import type {
  IPortraitSettings
} from "../types";
import printSheet from "./printSheet";

/** 先等比填充目标画幅，再以画幅百分比平移人像。可向外移动以调整头顶留白。 */
export default function framePortrait(source: HTMLCanvasElement, settings: IPortraitSettings): HTMLCanvasElement {
  const {
    size, color, scale, x, y, format
  } = settings;

  const {
    width, height
  } = size === "original" ? source : settings;

  if (
    size === "custom" &&
    (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || Math.min(width, height) < 32 || Math.max(width, height) > 4096)
  ) {
    throw new Error("自定义宽高须为 32 至 4096 之间的整数像素。");
  }

  const frame = createSurface(width, height, color);

  const context = getCanvasContext(frame);

  const ratio = (Math.max(width / source.width, height / source.height) * scale) / 100;

  const w = source.width * ratio;

  const h = source.height * ratio;

  context.imageSmoothingQuality = "high";
  context.drawImage(source, (width - w) / 2 + (x * width) / 100, (height - h) / 2 + (y * height) / 100, w, h);

  return format === "pdf" ? printSheet(frame) : frame;
}
