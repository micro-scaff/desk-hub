import assert from "node:assert/strict";
import test from "node:test";

import {
  decodeExcel,
  encodeExcel
} from "@/app/main/transfer/excel";
import validateSnapshot from "@/app/main/transfer/validateSnapshot";
import {
  defaultSettings,
  parseSettings
} from "@/settings/schema";

function snapshot() {
  return {
    settings: defaultSettings(true),
    tasks: [],
    notes: [],
    calendar: [],
    pets: null
  };
}

test("本地忽略旧文档开关和收藏，保留现有工具的开关和收藏顺序", () => {
  const parsed = parseSettings({
    enabled: {
      "word-pdf": false,
      "word-images": false,
      "ppt-images": false,
      "pdf-merge": false,
      "images-pdf": false
    },
    favorites: [
      "word-pdf",
      "notes",
      "pdf-merge",
      "images-pdf",
      "ppt-images",
      "calendar"
    ]
  }, true);

  assert.deepEqual(parsed.enabled, {
    ...defaultSettings(true).enabled,
    "images-pdf": false
  });
  assert.deepEqual(parsed.favorites, [
    "notes",
    "images-pdf",
    "calendar"
  ]);
});

test("当前文档工具的开关和收藏在本地、JSON 和 Excel 中保持一致", async () => {
  const data = snapshot();

  data.settings.enabled.word = false;
  data.settings.enabled.pdf = false;
  data.settings.favorites = [
    "ppt",
    "pdf",
    "images-pdf",
    "word"
  ];
  assert.deepEqual(parseSettings(data.settings, true), data.settings);
  assert.deepEqual(validateSnapshot(data).settings, data.settings);
  const file = await decodeExcel(await encodeExcel(data));

  assert.deepEqual(file.settings, data.settings);
});

async function rejectSettings(data, reason) {
  assert.throws(() => {
    return validateSnapshot(data);
  }, reason);
  await assert.rejects(decodeExcel(await encodeExcel(data)), reason);
}

test("JSON 和 Excel 拒绝旧文档收藏编号、缺失或无效的当前工具开关", async () => {
  const data = snapshot();

  data.settings.favorites = [
    "notes",
    "pdf-merge"
  ];
  await rejectSettings(data, /收藏列表无效/);
  data.settings.favorites = [];
  data.settings.enabled.pdf = "false";
  await rejectSettings(data, /设置数据/);
  delete data.settings.enabled.pdf;
  await rejectSettings(data, /设置数据/);
  delete data.settings.enabled.ppt;
  delete data.settings.enabled.word;
  await rejectSettings(data, /设置数据/);
});
