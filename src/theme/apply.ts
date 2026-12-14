import type {
  defaultAppearance
} from "./defaults";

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
  root.style.setProperty("--on-accent", luminance(appearance.primaryColor) > 0.179 ? "#000" : "#fff");
}
