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

// Chromium 108 没有 color-mix()。按主题中相同的 sRGB 比例混合两个不透明颜色。
function mix(accent: string, base: string, weight: number): string {
  const channels = [
    1,
    3,
    5
  ].map(index => {
    const a = Number.parseInt(accent.slice(index, index + 2), 16);

    const b = Number.parseInt(base.slice(index, index + 2), 16);

    return Math.round(a * weight + b * (1 - weight));
  });

  return `rgb(${channels.join(" ")})`;
}

const legacyScheme = CSS.supports("color", "light-dark(white, black)") ? null : window.matchMedia("(prefers-color-scheme: dark)");

function updatePalette(): void {
  const root = document.documentElement;

  const {
    mode
  } = root.dataset;

  const primaryColor = root.style.getPropertyValue("--accent");

  const dark = mode === "dark" || (mode === "system" && legacyScheme?.matches);

  root.dataset.palette = dark ? "dark" : "light";
  root.style.setProperty("--accent-soft", dark ? mix(primaryColor, "#212127", 0.25) : mix(primaryColor, "#ffffff", 0.12));
  root.style.setProperty("--accent-text", dark ? mix(primaryColor, "#ffffff", 0.48) : mix(primaryColor, "#15151d", 0.61));
}

legacyScheme?.addEventListener("change", updatePalette);

export function applyTheme(appearance: typeof defaultAppearance): void {
  const root = document.documentElement;

  root.dataset.mode = appearance.mode;
  root.style.setProperty("--accent", appearance.primaryColor);

  // 在黑白文字对比度相等的亮度附近切换前景色，兼顾深浅两类自定义主题色。
  const onAccent = luminance(appearance.primaryColor) > 0.179 ? "#000000" : "#ffffff";

  root.style.setProperty("--on-accent", onAccent);

  if (legacyScheme) {
    root.style.setProperty("--accent-hover", mix(appearance.primaryColor, onAccent, 0.91));
    root.style.setProperty("--selection", `${appearance.primaryColor}38`);
    updatePalette();
  }
}
