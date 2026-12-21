import type IRect from "@/shared/utils/geometry/IRect";

type TSize = Pick<IRect, "width" | "height">;

/** 只缩放预览的 CSS 尺寸，标注和导出始终使用原图坐标。 */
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
