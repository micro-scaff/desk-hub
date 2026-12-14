import assert from "node:assert/strict";
import test from "node:test";

import {
  cropText,
  lineGroups,
  textRegions
} from "@/modules/ocr/services/regions";

function region(left, top, width, height) {
  return {
    left,
    top,
    width,
    height
  };
}

test("先用原图坐标裁剪底部竖框，再逆时针旋转到识别方向", async () => {
  const info = {
    width: 288,
    height: 960,
    channels: 3
  };

  const data = Buffer.alloc(info.width * info.height * 3);

  const box = region(30, 530, 48, 300);

  // 在原框右上角和左下角写入不同颜色，同时检查位置和方向。
  data[(530 * 288 + 77) * 3] = 230;
  data[(829 * 288 + 30) * 3 + 1] = 180;
  const crop = await cropText({
    data,
    info
  }, box);

  assert.equal(crop.info.width, 300);
  assert.equal(crop.info.height, 48);
  assert.equal(crop.data[0], 230);
  assert.equal(crop.data.at(-2), 180);

  // 逆时针 90° 的源图（顺时针 270°）需要改为顺时针旋转，才能恢复阅读方向。
  const reversed = await cropText({
    data,
    info
  }, box, true);

  assert.equal(reversed.info.width, 300);
  assert.equal(reversed.info.height, 48);
  assert.equal(reversed.data[1], 180);
  assert.equal(reversed.data.at(-3), 230);
});

test("倒置横框先按原坐标裁剪，再旋转 180°，保留两端标记", async () => {
  const info = {
    width: 360,
    height: 180,
    channels: 3
  };

  const data = Buffer.alloc(info.width * info.height * 3);

  data[(90 * 360 + 15) * 3] = 81;
  data[(137 * 360 + 214) * 3 + 2] = 154;
  const crop = await cropText({
    data,
    info
  }, region(15, 90, 200, 48), true);

  assert.equal(crop.info.width, 200);
  assert.equal(crop.info.height, 48);
  assert.equal(crop.data[2], 154);
  assert.equal(crop.data.at(-3), 81);
});

test("同一行的连续重叠框合并到完整外边界，仅相接的词和下一行保持独立", () => {
  const boxes = [
    region(57, 9, 30, 16),
    region(87, 8, 30, 16),
    region(10, 22, 50, 16),
    region(10, 8, 30, 16),
    region(35, 6, 24, 16)
  ];

  const original = structuredClone(boxes);

  assert.deepEqual(lineGroups(boxes), [
    [
      region(10, 6, 77, 19),
      region(87, 8, 30, 16)
    ],
    [
      region(10, 22, 50, 16)
    ]
  ]);
  assert.deepEqual(boxes, original);
});

test("同列竖框按高度范围合并，方向不同的重叠框仍分别保留", () => {
  const first = region(50, 12, 16, 80);

  const next = region(52, 90, 16, 80);

  assert.deepEqual(lineGroups([
    next,
    first
  ]), [
    [
      region(50, 12, 18, 158)
    ]
  ]);
  const horizontal = region(12, 42, 60, 20);

  assert.deepEqual(lineGroups([
    first,
    horizontal
  ]), [
    [
      horizontal,
      first
    ]
  ]);
});

test("全页竖框从右到左分列，横排从左到右分行", () => {
  const first = region(125, 50, 20, 100);

  const second = region(125, 180, 20, 100);

  const third = region(40, 50, 20, 100);

  assert.deepEqual(lineGroups([
    third,
    second,
    first
  ]), [
    [
      first,
      second
    ],
    [
      third
    ]
  ]);
  const horizontal = region(0, 90, 70, 20);

  assert.deepEqual(lineGroups([
    first,
    horizontal
  ]), [
    [
      horizontal,
      first
    ]
  ]);
});

test("空白得分图不产生文字，贴边的笔画补齐后不会超出原图", () => {
  const scores = new Float32Array(100);

  assert.deepEqual(textRegions(scores, 10, 10), []);
  scores.fill(1, 0, 30);
  const [
    box
  ] = textRegions(scores, 10, 10);

  assert.equal(box.left, 0);
  assert.equal(box.top, 0);
  assert.equal(box.width, 10);
  assert.ok(box.height >= 3 && box.height <= 10);
});
