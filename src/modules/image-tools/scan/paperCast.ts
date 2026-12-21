/** 估算室内偏黄或偏蓝的纸底色。只有大部分亮区色调一致时才采用，避免把章印当纸色。 */
export default function paperCast({
  width, height, data
}: ImageData): [number, number] {
  const step = Math.max(1, Math.floor(Math.max(width, height) / 120));

  const reds: number[] = [];

  const blues: number[] = [];

  let total = 0;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const index = 4 * (x + width * y);

      const r = data[index];

      const g = data[index + 1];

      const b = data[index + 2];

      total++;

      if (g >= 128 && Math.max(r, g, b) - Math.min(r, g, b) < 86) {
        reds.push((r - g) / g);
        blues.push((b - g) / g);
      }
    }
  }

  if (reds.length < total * 0.35) {
    return [
      0,
      0
    ];
  }

  function dominant(values: number[]): number {
    values.sort((a, b) => {
      return a - b;
    });
    const median = values[Math.floor(values.length / 2)];

    const near = values.filter(value => {
      return Math.abs(value - median) <= 0.06;
    });

    return near.length >= values.length * 0.6 ? median : 0;
  }

  return [
    dominant(reds),
    dominant(blues)
  ];
}
