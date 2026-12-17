import assert from "node:assert/strict";
import test from "node:test";

import {
  annotationHistory
} from "@/modules/screenshot/utils/drawing";
import brushInk from "@/modules/screenshot/utils/drawing/brushInk";
import parsePalette from "@/modules/screenshot/utils/palette/parsePalette";
import parsePreferences from "@/modules/screenshot/utils/palette/parsePreferences";

const preferences = {
  name: "工作",
  colors: [
    "#AA0000",
    "#aa0000ff",
    "#00ff00cc"
  ],
  nibs: [
    1,
    5
  ],
  brushes: {
    arrow: {
      color: "#ababab66",
      width: 5
    }
  }
};

test("序号取当前历史中的最后一项，切换画笔按工具恢复透明度和宽度", () => {
  const badge = {
    id: "custom",
    points: [],
    tool: "badge",
    counter: 12
  };

  const state = annotationHistory({
    marks: [],
    redo: []
  }, badge);

  const undone = annotationHistory(state, "undo");

  const redone = annotationHistory(undone, "redo");

  assert.equal(brushInk("badge", preferences, state.marks).counter, 13);
  assert.equal(brushInk("badge", preferences, undone.marks).counter, 1);
  assert.equal(brushInk("badge", preferences, redone.marks).counter, 13);
  const sequence = {
    start: 12
  };

  assert.equal(brushInk("badge", preferences, undone.marks, sequence).counter, 12);
  assert.equal(brushInk("badge", preferences, redone.marks, sequence).counter, 13);
  const arrow = brushInk("arrow", preferences, []);

  assert.equal(arrow.color, "#ababab");
  assert.equal(arrow.opacity, .4);
  assert.equal(arrow.lineWidth, 5);
  assert.notEqual(arrow.color, brushInk("pen", preferences, []).color);
});

test("调色板导入标准化 HEX 并拒绝非法色值、超量颜色和无效笔尖，不修改原值", () => {
  assert.deepEqual(parsePalette(preferences), {
    name: "工作",
    colors: [
      "#aa0000ff",
      "#00ff00cc"
    ]
  });
  assert.throws(() => {
    return parsePalette({
      ...preferences,
      colors: [
        "url(bad)"
      ]
    });
  });
  assert.throws(() => {
    return parsePalette({
      ...preferences,
      colors: Array.from({
        length: 25
      }, () => {
        return "#ff00aa";
      })
    });
  });
  assert.throws(() => {
    return parsePreferences({
      ...preferences,
      nibs: []
    });
  });
  assert.throws(() => {
    return parsePreferences({
      ...preferences,
      nibs: [
        1,
        2,
        3,
        4,
        5,
        6
      ]
    });
  });
  assert.throws(() => {
    return parsePreferences({
      ...preferences,
      nibs: [
        Infinity
      ]
    });
  });
  assert.deepEqual(parsePreferences(preferences).nibs, preferences.nibs);
  assert.equal(preferences.colors.length, 3);
});
