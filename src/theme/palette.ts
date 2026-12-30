/**
 * 兼容 Chromium 108。用同一套 sRGB 计算为系统主题和自选颜色配对前景色。
 * @param hex 带井号的六位十六进制颜色。
 * @returns 依次排列的红、绿、蓝三个通道值。
 */
function channels(hex: string): number[] {
  return [
    1,
    3,
    5
  ].map(index => {
    return Number.parseInt(hex.slice(index, index + 2), 16);
  });
}

function luminance(hex: string): number {
  const [
    r,
    g,
    b
  ] = channels(hex).map(value => {
    const srgb = value / 255;

    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function mix(color: string, base: string, weight: number): string {
  const background = channels(base);

  const rgb = channels(color).map((value, i) => {
    const mixed = Math.round(value * weight + background[i] * (1 - weight));

    return mixed.toString(16).padStart(2, "0");
  });

  return `#${rgb.join("")}`;
}

/**
 * 根据主题色和明暗模式生成界面配色。
 * @param accent 用户选择的强调色。
 * @param dark 是否使用深色模式。
 * @returns 页面使用的 CSS 变量名与色值映射。
 */
export default function palette(accent: string, dark: boolean): Record<string, string> {
  const white = "#ffffff";

  const black = "#000000";

  const surface = dark ? "#22232b" : white;

  const onAccent = luminance(accent) > 0.179 ? black : white;

  const edge = onAccent === white ? black : white;

  // 以选中项背景为准测量，避免亮黄、纯白等自选色在浅底上不可读。
  const ink = dark ? white : "#18192a";

  let text = ink;

  let soft = surface;

  for (let weight = dark ? 55 : 85; weight >= 0; weight -= 5) {
    text = mix(accent, ink, weight / 100);
    soft = mix(text, surface, dark ? 0.16 : 0.1);

    const ratio = (luminance(text) + 0.05) / (luminance(soft) + 0.05);

    if ((dark ? ratio : 1 / ratio) >= 4.8) {
      break;
    }
  }

  return {
    "--surface": surface,
    "--accent": accent,
    "--on-accent": onAccent,
    "--accent-hover": mix(accent, edge, 0.9),
    "--accent-pressed": mix(accent, edge, 0.8),
    "--accent-text": text,
    "--accent-soft": soft,
    "--accent-faint": mix(text, surface, dark ? 0.06 : 0.035),
    "--selection": `${text}38`
  };
}
