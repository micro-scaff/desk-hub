/**
 * 按区域采样亮度的第 90 百分位数，减小墨迹和局部高光对曝光估计的影响。
 * @param props 用于估算纸底亮度的图像。
 * @param props.width 图像宽度，单位为像素。
 * @param props.height 图像高度，单位为像素。
 * @param props.data 逐行排列的 RGBA 像素。
 * @returns 接收像素坐标并插值得到该处纸底亮度的函数。
 */
export default function lightMap({
  width, height, data
}: ImageData): (x: number, y: number) => number {
  const edge = Math.max(16, Math.round(Math.min(width, height) / 20));

  const step = Math.max(1, Math.floor(edge / 32));

  const columns = Math.ceil(width / edge);

  const rows = Math.ceil(height / edge);

  const paper = new Uint8Array(columns * rows);

  const bins = new Uint32Array(256);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      bins.fill(0);
      let count = 0;

      const endY = Math.min((row + 1) * edge, height);

      const endX = Math.min((col + 1) * edge, width);

      for (let y = row * edge; y < endY; y += step) {
        for (let x = col * edge; x < endX; x += step) {
          const i = (y * width + x) * 4;

          const r = data[i];

          const g = data[i + 1];

          const b = data[i + 2];

          const level = Math.round(0.299 * r + 0.587 * g + 0.114 * b);

          bins[level]++;
          count++;
        }
      }

      let remaining = count * 0.1;

      let white = 255;

      while (white > 100 && remaining > bins[white]) {
        remaining -= bins[white--];
      }

      paper[row * columns + col] = white;
    }
  }

  return (x, y) => {
    const cx = Math.max(0, x / edge - 0.5);

    const cy = Math.max(0, y / edge - 0.5);

    const left = Math.floor(cx);

    const right = Math.min(columns - 1, left + 1);

    const top = Math.floor(cy) * columns;

    const bottom = Math.min(rows - 1, Math.floor(cy) + 1) * columns;

    const dx = cx - left;

    const dy = cy - Math.floor(cy);

    const a = paper[top + left] * (1 - dx) + paper[top + right] * dx;

    const b = paper[bottom + left] * (1 - dx) + paper[bottom + right] * dx;

    return a * (1 - dy) + b * dy;
  };
}
