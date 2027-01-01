/**
 * 计算视频源等比缩放后在固定录制画布内占用的区域。
 */
import type IRect from "@/shared/utils/geometry/IRect";

import type geometry from "../utils/geometry";

/**
 * 将选区居中，供背景、标注和隐私遮挡共用，避免各层分别换算黑边。
 * @param crop 录制源当前的裁剪宽高，单位为像素。
 * @param output 录制画布的固定宽高，单位为像素。
 * @returns 不含黑边的有效画面。
 */
export default function videoArea(crop: ReturnType<typeof geometry>, output: Pick<IRect, "width" | "height">): IRect {
  const scale = Math.min(output.width / crop.w, output.height / crop.h);

  const width = Math.max(1, Math.round(crop.w * scale));

  const height = Math.max(1, Math.round(crop.h * scale));

  return {
    x: Math.floor((output.width - width) / 2),
    y: Math.floor((output.height - height) / 2),
    width,
    height
  };
}
