/**
 * 比较文字上边缘的水平投影，估计使文字行恢复水平所需的旋转量。
 * @param props 待纠偏的图像。
 * @param props.data 逐行排列的 RGBA 像素。
 * @param props.width 手动转向前的像素宽度。
 * @param props.height 手动转向前的像素高度。
 * @param turns 手动顺时针旋转的直角数，用于确定文字行方向。
 * @returns 纠偏角度，以度为单位，缺少明显文字行时返回零。
 */
export default function skewAngle({
  data, width: sourceWidth, height: sourceHeight
}: ImageData, turns = 0): number {

  // 对横放的文稿交换采样坐标，不再为纠偏创建一张等大的中间画布。
  const sideways = turns % 2 !== 0;

  const width = sideways ? sourceHeight : sourceWidth;

  const height = sideways ? sourceWidth : sourceHeight;

  const step = Math.max(1, Math.round(Math.max(width, height) / 700));

  const points: number[] = [];

  const scale = 650 / Math.max(width, height);

  // 取彩色笔迹与白纸反差最大的通道，避免红字仅因红通道亮就被当作空白。
  function tone(i: number): number {
    return Math.min(data[i], data[i + 1], data[i + 2]);
  }

  for (let y = step; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (sideways ? (sourceHeight - 1 - x) * sourceWidth + y : y * width + x) * 4;

      if (tone(i) < 130 && tone(i - step * (sideways ? 1 : width) * 4) > 180) {
        points.push(x * scale, y * scale);
      }
    }
  }

  if (points.length < 100) {
    return 0;
  }

  const rows = new Uint32Array(900);

  let best = 0;

  let correction = 0;

  let baseline = 0;

  for (let tick = -40; tick <= 40; tick++) {
    const angle = tick / 4;

    const slope = Math.tan((angle * Math.PI) / 180);

    rows.fill(0);

    for (let i = 0; i < points.length; i += 2) {
      rows[Math.round(points[i + 1] + points[i] * slope) + 120]++;
    }

    let score = 0;

    for (const count of rows) {
      score += count * count;
    }

    if (tick === 0) {
      baseline = score;
    }

    if (score > best) {
      best = score;
      correction = angle;
    }
  }

  // 没有显著文字行时保持原图，避免给照片或空白纸张额外旋转。
  return best > baseline * 1.12 ? correction : 0;
}
