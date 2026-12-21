import assert from "node:assert/strict";
import test from "node:test";

import parseColor from "@/shared/components/ColorField/parseColor";
import formatColor from "@/shared/components/ColorField/formatColor";

test("从色板、HEX 和灰阶切换后保留原色值", () => {
  for (const hex of [
    "#000000",
    "#FFFFFF",
    "#808080",
    "#040810",
    "#8050C7",
    "#ff0000",
    "#00ff00",
    "#0000ff",
    "#ffcf37",
    "#bf218b",
    "#d8cfee"
  ]) {
    assert.equal(formatColor(...parseColor(hex)), hex.toLowerCase());
  }

  assert.equal(formatColor(360, 1, 1), "#ff0000");
  assert.equal(formatColor(90, 0, 1), "#ffffff");
  assert.equal(formatColor(180, 0.5, 1), "#80ffff");
});
