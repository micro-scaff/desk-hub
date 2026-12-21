/** 显示逻辑尺寸保留两位小数，原图像素不受单位切换影响。 */
export default function pixelUnit(value:number, scale:number): string {
  return String(Number((value / scale).toFixed(2)));
}
