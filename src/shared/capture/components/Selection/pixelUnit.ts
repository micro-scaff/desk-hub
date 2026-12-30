/**
 * 显示逻辑尺寸保留两位小数，原图像素不受单位切换影响。
 * @param value 原图像素数。
 * @param scale 每个显示单位对应的原图像素数。
 * @returns 去除多余小数零的尺寸文本。
 */
export default function pixelUnit(value:number, scale:number): string {
  return String(Number((value / scale).toFixed(2)));
}
