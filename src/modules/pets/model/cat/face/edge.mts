/** 同一条眼眶曲线用于原画裁切、蒙皮变形和调试轮廓。 */

/**
 * 按从眼角到眼角等间隔采样的十七个点，插值得到眼缘位置。
 * @param samples 当前年龄与视角下沿原稿眼轴测量的垂直偏移量。
 * @param x 相对眼中心的横坐标，两个眼角分别为 -1 与 1。
 * @returns 沿局部纵轴的原画像素偏移。
 */
export default function edge(samples: number[], x: number): number {
  const t = Math.max(0, Math.min(16, (x + 1) * 8));

  const left = Math.min(15, Math.floor(t));

  return samples[left] + (samples[left + 1] - samples[left]) * (t - left);
}
