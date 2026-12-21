import assert from "node:assert/strict";
import test from "node:test";

import {
  presets
} from "@/theme/defaults";
import palette from "@/theme/palette";

function luminance(hex) {
  const weights = [
    0.2126,
    0.7152,
    0.0722
  ];

  let sum = 0;

  for (const [
    index,
    weight
  ] of weights.entries()) {
    const channel = hex.slice(1 + index * 2, 3 + index * 2);

    const value = Number.parseInt(channel, 16) / 255;

    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

    sum += weight * linear;
  }

  return sum;
}

function check(text, background) {
  const ratio = (luminance(text) + 0.05) / (luminance(background) + 0.05);

  assert.ok(Math.max(ratio, 1 / ratio) >= 4.5, `${text} on ${background}`);
}

test("预设及极端自选主题色在明暗模式下保持按钮、选中项和强调文字对比度", () => {
  const accents = presets.map(preset => {
    return preset.color;
  });

  accents.push("#FFFFFF", "#000000", "#FFFF00", "#00FF00", "#FF00FF", "#757575", "#767676");

  for (const accent of accents) {
    for (const dark of [
      true,
      false
    ]) {
      const colors = palette(accent, dark);

      assert.equal(colors["--accent"], accent);
      check(colors["--on-accent"], accent);
      check(colors["--on-accent"], colors["--accent-hover"]);
      check(colors["--on-accent"], colors["--accent-pressed"]);
      check(colors["--accent-text"], colors["--accent-soft"]);
      check(colors["--accent-text"], colors["--accent-faint"]);
      check(colors["--accent-text"], colors["--surface"]);
    }
  }
});
