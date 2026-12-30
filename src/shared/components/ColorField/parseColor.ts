/**
 * 将六位色值分解为色相、饱和度和明度，后两项取值为 0 到 1。
 * @param hex 带井号的六位十六进制颜色。
 * @returns 依次包含色相角度、饱和度和明度的元组。
 */
export default function parseColor(hex: string): [number, number, number] {
  const [
    red,
    green,
    blue
  ] = [
    1,
    3,
    5
  ].map(index => {
    return Number.parseInt(hex.slice(index, index + 2), 16) / 255;
  });

  const max = Math.max(red, green, blue);

  const delta = max - Math.min(red, green, blue);

  if (delta === 0) {
    return [
      0,
      0,
      max
    ];
  }

  let sector = (red - green) / delta + 4;

  if (max === red) {
    sector = (green - blue) / delta;
  } else if (max === green) {
    sector = (blue - red) / delta + 2;
  }

  return [
    (sector * 60 + 360) % 360,
    delta / max,
    max
  ];
}
