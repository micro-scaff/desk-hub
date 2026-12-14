import type {
  defaultAppearance
} from "./defaults";

/** 先把 sRGB 各通道转成线性值，再计算相对亮度。 */
function luminance(hex: string): number {
  const [
    r,
    g,
    b
  ] = [
    1,
    3,
    5
  ].map(index => {
    const srgb = Number.parseInt(hex.slice(index, index + 2), 16) / 255;

    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function applyTheme(appearance: typeof defaultAppearance): void {
  const root = document.documentElement;

  root.dataset.mode = appearance.mode;
  root.style.setProperty("--accent", appearance.primaryColor);

  // 在黑白文字对比度相等的亮度附近切换前景色，兼顾深浅两类自定义主题色。
  root.style.setProperty("--on-accent", luminance(appearance.primaryColor) > 0.179 ? "#000" : "#fff");
}
