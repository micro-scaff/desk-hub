/** HSV 转换为与截图标注、图片处理等工具通用的 RGB 色值。 */
export default function formatColor(hue: number, saturation: number, value: number): string {
  const channels = [
    5,
    3,
    1
  ].map(offset => {
    const sector = (offset + hue / 60) % 6;

    const scale = Math.max(0, Math.min(sector, 4 - sector, 1));

    const byte = Math.round(255 * value * (1 - saturation * scale));

    return byte.toString(16).padStart(2, "0");
  });

  return `#${channels.join("")}`;
}
