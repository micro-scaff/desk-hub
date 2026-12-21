import type {
  defaultAppearance
} from "./defaults";
import palette from "./palette";

const system = window.matchMedia("(prefers-color-scheme: dark)");

function updatePalette(): void {
  const root = document.documentElement;

  const accent = root.style.getPropertyValue("--accent");

  if (!accent) {
    return;
  }

  const dark = root.dataset.mode === "dark" || (root.dataset.mode === "system" && system.matches);

  root.dataset.palette = dark ? "dark" : "light";

  const variables = Object.entries(palette(accent, dark));

  for (const [
    name,
    value
  ] of variables) {
    root.style.setProperty(name, value);
  }
}

system.addEventListener("change", updatePalette);

export function applyTheme(appearance: typeof defaultAppearance): void {
  const root = document.documentElement;

  root.dataset.mode = appearance.mode;
  root.dataset.sidebarMode = appearance.sidebarMode;
  root.style.setProperty("--accent", appearance.primaryColor);
  updatePalette();
}
