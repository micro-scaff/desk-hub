import assert from "node:assert/strict";
import test from "node:test";

import formatSize from "@/modules/screen-recorder/utils/history/formatSize";
import initialView from "@/modules/screen-recorder/constants/initialView";
import recordingName from "@/modules/screen-recorder/utils/recordingName";
import visibleRecordings from "@/modules/screen-recorder/utils/history/visibleRecordings";

const first = {
  name: "2026-12-31 15:33:10",
  audioOnly: false,
  created: new Date(2026, 11, 31, 15, 33, 10).getTime(),
  size: 1060,
  duration: 7
};

const second = {
  name: "Demo 12",
  audioOnly: true,
  created: new Date(2026, 0, 2, 3, 4, 5).getTime(),
  size: 9350,
  duration: 5
};

const items = Object.freeze([
  second,
  first
]);

function rows(view) {
  return visibleRecordings(items, {
    ...initialView,
    ...view
  });
}

test("录制历史以本地时间展示，按文件名、日期或时间搜索，可叠加录制类型", () => {
  assert.equal(recordingName(first.created), "2026-12-31 15:33:10");
  assert.equal(recordingName(second.created), "2026-01-02 03:04:05");
  assert.deepEqual(rows({
    query: "20261231153310"
  }), [
    first
  ]);
  assert.deepEqual(rows({
    query: "2026-12-31 15：33：10"
  }), [
    first
  ]);
  assert.deepEqual(rows({
    query: "2026/01/02",
    filter: "audio"
  }), [
    second
  ]);
  assert.deepEqual(rows({
    query: "03:04:05"
  }), [
    second
  ]);
  assert.deepEqual(rows({
    query: "demo",
    filter: "video"
  }), []);
  assert.deepEqual(rows({
    query: " Demo "
  }), [
    second
  ]);
});

test("按大小、时长及录制时间的实际数值排序，原列表顺序不变", () => {
  assert.deepEqual(rows({}), [
    first,
    second
  ]);
  assert.deepEqual(rows({
    sort: "size"
  }), [
    second,
    first
  ]);
  assert.deepEqual(rows({
    sort: "duration",
    descending: false
  }), [
    second,
    first
  ]);
  assert.deepEqual(rows({
    sort: "size",
    descending: false
  }), [
    first,
    second
  ]);
  assert.deepEqual(items, [
    second,
    first
  ]);
});

test("录制历史对短音频和大体积视频显示恰当的容量单位", () => {
  assert.equal(formatSize(0), "0 B");
  assert.equal(formatSize(512), "512 B");
  assert.equal(formatSize(65_536), "64.0 KB");
  assert.equal(formatSize(1_572_864), "1.5 MB");
  assert.equal(formatSize(2 ** 30), "1.0 GB");
});
