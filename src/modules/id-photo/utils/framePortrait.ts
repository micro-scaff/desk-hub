import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";

import type {
  IPortraitSettings
} from "../types";
import printSheet from "./printSheet";

/**
 * 将人像等比缩放并按画幅百分比平移，保留原始人像供后续换底。
 * @param source 已按用户选择完成抠图或保留背景的人像画布。
 * @param settings 照片尺寸、底色、缩放、偏移和导出格式。
 * @returns 单张证件照画布，选择 PDF 时返回排好版的六寸相纸画布。
 */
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
