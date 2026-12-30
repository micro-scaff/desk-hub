/**
 * 依据像素与邻域的亮度差锐化细节，用一行缓冲保留原始亮度。
 * @param props 要增强细节的扫描图像。
 * @param props.width 图像宽度，单位为像素。
 * @param props.height 图像高度，单位为像素。
 * @param props.data 原地写入锐化结果的 RGBA 像素缓冲区。
 * @param strength 清晰度百分比。
 * @returns {void} 直接更新图像内部像素的颜色通道。
 */
export default function sharpen({
  width, height, data
}: ImageData, strength: number): void {
  const previous = new Uint8Array(width);

  const amount = strength / 100;

  function gray(i: number): number {
    return Math.round((data[i] + data[i + 1] * 2 + data[i + 2]) / 4);
  }

  for (let x = 0; x < width; x++) {
    previous[x] = gray(x * 4);
  }

  for (let y = 1; y < height - 1; y++) {
    let left = gray(y * width * 4);

    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;

      const center = gray(i);

      const neighbors = (left + previous[x] + gray(i + 4) + gray(i + width * 4)) / 4;

      const detail = amount * Math.max(-40, Math.min(28, (center - neighbors) * 1.8));

      previous[x] = center;
      left = center;
      data[i] += detail;
      data[i + 1] += detail;
      data[i + 2] += detail;
    }
  }
}
