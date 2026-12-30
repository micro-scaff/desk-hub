import type IRect from "@/shared/utils/geometry/IRect";

type TSize = Pick<IRect, "width" | "height">;

/**
 * 计算图片预览的 CSS 尺寸，标注与导出仍使用原图坐标。
 * @param image 图片原始像素尺寸。
 * @param space 预览区可用的宽度和高度。
 * @param mode 适应宽度、完整显示或指定的缩放倍数。
 * @returns 显示尺寸、当前比例以及可用的相邻缩放档位。
 */
export default function canvasViewport(image: TSize, space: TSize, mode: "width" | "all" | number): TSize & {
  scale: number;
  smaller?: number;
  larger?: number;
} {
  const fitWidth = space.width / image.width;

  const scale = typeof mode === "number" ? mode : (mode === "width" ? fitWidth : Math.min(fitWidth, space.height / image.height));

  return {
    width: Math.max(1, Math.round(image.width * scale)),
    height: Math.max(1, Math.round(image.height * scale)),
    scale,
    smaller: scale > 0.1 ? Math.min(3, Math.max(0.1, scale / 1.25)) : undefined,
    larger: scale < 3 ? Math.max(0.1, Math.min(3, scale * 1.25)) : undefined
  };
}
