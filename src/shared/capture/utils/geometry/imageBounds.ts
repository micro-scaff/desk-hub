import type IRect from "@/shared/utils/geometry/IRect";

/** 用图片原始尺寸计算全选范围，避免预览缩放影响导出分辨率。 */
export default function imageBounds(image: HTMLImageElement | HTMLCanvasElement): IRect {
  return {
    x: 0,
    y: 0,
    width: "naturalWidth" in image ? image.naturalWidth : image.width,
    height: "naturalHeight" in image ? image.naturalHeight : image.height
  };
}
