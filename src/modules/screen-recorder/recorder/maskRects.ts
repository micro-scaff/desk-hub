/**
 * 在采集开始前锁定每个遮挡的样式，并换算为最终画面的像素区域。
 */
import type IRect from "@/shared/utils/geometry/IRect";

import type {
  IMask,
  IOptions
} from "../types";
import type geometry from "../utils/geometry";
import message from "../utils/message";
import maskIssue from "../utils/setup/maskIssue";

/**
 * 将选区内的比例换回原始视频坐标，补偿裁剪向内取整时丢弃的边缘。
 * @param options 创建本次会话时的配置。
 * @param video 实际采集的完整画面。
 * @param crop 原始像素中的有效选区。
 * @param area 缩放后去掉黑边的画面。
 * @returns 本次录制固定使用的整数矩形与样式，无法可靠定位时拒绝开始录制。
 */
export default function maskRects(options: IOptions, video: Pick<HTMLVideoElement, "videoWidth" | "videoHeight">, crop: ReturnType<typeof geometry>, area: IRect): IMask[] {
  const {
    masks, maskSource: source
  } = options;

  if (masks.length === 0) {
    return [];
  }

  const {
    videoWidth, videoHeight
  } = video;

  if (!source || maskIssue(options, source) || !Number.isFinite(source.width + source.height)) {
    throw new Error(message("maskMismatch"));
  }

  // 缩略图可能按比例缩放后取整，允许短边存在一个缩略图像素和一个采集像素的误差。
  const difference = Math.abs(source.width * videoHeight - source.height * videoWidth);

  if (difference > Math.max(videoWidth, videoHeight) + Math.max(source.width, source.height)) {
    throw new Error(message("maskMismatch"));
  }

  const region = options.mode === "region" ? options.region : undefined;

  const originX = (region?.x ?? 0) * videoWidth - crop.x;

  const originY = (region?.y ?? 0) * videoHeight - crop.y;

  const width = (region?.width ?? 1) * videoWidth;

  const height = (region?.height ?? 1) * videoHeight;

  return masks.map(box => {
    const right = box.x + box.width;

    const bottom = box.y + box.height;

    if (!(box.x >= 0 && box.y >= 0 && box.width > 0 && box.height > 0 && right <= 1 + 1e-8 && bottom <= 1 + 1e-8)) {
      throw new Error(message("maskMismatch"));
    }

    const left = Math.max(0, Math.floor((originX + box.x * width) * area.width / crop.w));

    const top = Math.max(0, Math.floor((originY + box.y * height) * area.height / crop.h));

    const endX = Math.min(area.width, Math.ceil((originX + right * width) * area.width / crop.w));

    const endY = Math.min(area.height, Math.ceil((originY + bottom * height) * area.height / crop.h));

    if (!(endX > left && endY > top)) {
      throw new Error(message("maskMismatch"));
    }

    return {
      ...box,
      x: area.x + left,
      y: area.y + top,
      width: endX - left,
      height: endY - top
    };
  });
}
