import type IRect from "@/shared/utils/geometry/IRect";

/**
 * 读取图像的原始像素范围，避免预览缩放影响全选尺寸。
 * @param image 已加载的图片元素或原尺寸画布。
 * @returns 从左上角开始并覆盖整幅图像的矩形。
 */
export default function imageBounds(image: HTMLImageElement | HTMLCanvasElement): IRect {
  return {
    x: 0,
    y: 0,
    width: "naturalWidth" in image ? image.naturalWidth : image.width,
    height: "naturalHeight" in image ? image.naturalHeight : image.height
  };
}
