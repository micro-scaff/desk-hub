/**
 * 在透视校正和旋转插值结束后，将灰度像素原地转成纯黑白。
 * @param props 待二值化的图像数据。
 * @param props.data 按 RGBA 排列的像素缓冲区，保留透明度通道。
 * @returns {void} 直接写回原图的颜色通道。
 */
export default function binarize({
  data
}: ImageData): void {
  for (let i = 0; i < data.length; i += 4) {
    const value = data[i] < 166 ? 0 : 255;

    data[i] = value;
    data[i + 1] = value;
    data[i + 2] = value;
  }
}
