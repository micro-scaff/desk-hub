/** 用局部最亮值估算纸张受光程度，双线性插值减少网格边界，再按需二值化。 */
export default function scanPixels({
  width, height, data
}: ImageData, strength: number, binary: boolean): void {
  const size = Math.max(16, Math.round(Math.min(width, height) / 18));

  const columns = Math.ceil(width / size);

  const rows = Math.ceil(height / size);

  const paper = new Uint8Array(columns * rows).fill(72);

  const amount = strength / 100;

  for (let y = 0; y < height; y++) {
    const row = Math.floor(y / size) * columns;

    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x);

      const alpha = data[i + 3] / 255;

      const gray = alpha * (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) + (1 - alpha) * 255;

      data[i] = gray;
      const cell = row + Math.floor(x / size);

      paper[cell] = Math.max(paper[cell], data[i]);
    }
  }

  for (let y = 0; y < height; y++) {
    const cy = Math.max(0, y / size - 0.5);

    const top = Math.floor(cy) * columns;

    const bottom = Math.min(rows - 1, Math.floor(cy) + 1) * columns;

    const dy = cy - Math.floor(cy);

    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x);

      const cx = Math.max(0, x / size - 0.5);

      const left = Math.floor(cx);

      const right = Math.min(columns - 1, left + 1);

      const dx = cx - left;

      const a = paper[top + left] * (1 - dx) + paper[top + right] * dx;

      const b = paper[bottom + left] * (1 - dx) + paper[bottom + right] * dx;

      const white = a * (1 - dy) + b * dy;

      const gray = data[i];

      const enhanced = ((gray * 255) / white - 150) * 1.5 + 175;

      const value = (1 - amount) * gray + amount * enhanced;

      const level = binary ? (value < 166 ? 0 : 255) : value;

      data[i] = level;
      data[i + 1] = level;
      data[i + 2] = level;
      data[i + 3] = 255;
    }
  }
}
