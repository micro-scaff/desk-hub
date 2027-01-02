/** 按画板自身的不透明度分布，剔除连成一片的浅色残底，保留边缘细毛。 */

/**
 * 透明画板的空白像素直接沿用。若残底占满画布，在背景峰与实体峰之间选低谷作透明端。
 * @param data 整张画板的 RGBA 字节，原位校正透明通道。
 * @returns {void} 无返回值。
 */
export default function sheetAlpha(data: Uint8Array): void {
  const hist = new Uint32Array(256);

  for (let i = 3; i < data.length; i += 4) {
    hist[data[i]]++;
  }

  if (hist[0] + hist[1] + hist[2] > data.length / 40) {
    return;
  }

  // 主体至少占画布的十分之一。按分位数找实色端，忽略极少数过亮或不透明的离群点。
  let mass = 0;

  let peak = 255;

  while (peak > 0 && mass + hist[peak] < data.length / 40) {
    mass += hist[peak];
    peak--;
  }

  let background = 0;

  mass = 0;

  while (background < peak && mass + hist[background] < data.length / 16) {
    mass += hist[background];
    background++;
  }

  let density = Infinity;

  let start = background;

  // 使用局部计数，避免量化误差；两峰很近时缩小取样范围。
  const radius = peak - background < 48 ? 2 : 4;

  const padding = radius === 2 ? 2 : 6;

  for (let a = peak - 4 * radius; a > Math.max(radius, background); a--) {
    let local = 0;

    for (let k = a - radius; k <= a + radius; k++) {
      local += hist[k];
    }

    if (local < density) {
      density = local;
      start = a;
    }
  }

  const range = Math.max(1, peak - padding - start);

  for (let i = 3; i < data.length; i += 4) {
    const alpha = Math.min(1, Math.max(0, (data[i] - start) / range));

    data[i] = Math.round(alpha * alpha * (3 - 2 * alpha) * 255);
  }
}
