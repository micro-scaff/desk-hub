/**
 * 检查遮挡的百分比编辑、画面边界及单个区域样式的独立性。
 */
import assert from "node:assert/strict";
import test from "node:test";

import adjustMask from "@/modules/screen-recorder/utils/setup/adjustMask";
import config from "@/modules/screen-recorder/utils/setup/config";
import mergeSetup from "@/modules/screen-recorder/utils/setup/mergeSetup";

const mask = Object.freeze({
  x: 0.125,
  y: 0.25,
  width: 0.25,
  height: 0.5,
  effect: "blur",
  strength: 7
});

test("输入百分比最多移动到画面边缘，尺寸与样式不变", () => {
  assert.deepEqual(adjustMask(mask, "x", 0.9), {
    ...mask,
    x: 0.75
  });
  assert.equal(adjustMask(mask, "y", -0.01).y, 0);
  assert.equal(adjustMask(mask, "y", 0.45).y, 0.45);
  assert.equal(adjustMask(mask, "x", NaN), mask);
});

test("修改尺寸固定左上角，输入空值、零或越界值不会丢失原有遮挡", () => {
  assert.deepEqual(adjustMask(mask, "width", 1), {
    ...mask,
    width: 0.875
  });
  assert.equal(adjustMask(mask, "height", 0), mask);
  assert.equal(adjustMask(mask, "width", -0.5), mask);
  assert.equal(adjustMask(mask, "height", 1).height, 0.75);
  assert.equal(adjustMask(mask, "width", Infinity), mask);
});

test("只更新选中区域的样式和尺寸，移除该区域后保留另一项和来源绑定", () => {
  const source = {
    id: "screen:1:0",
    width: 900,
    height: 540
  };

  const original = {
    ...config(),
    sourceId: source.id,
    maskSource: source,
    masks: [
      mask,
      {
        ...mask,
        effect: "solid",
        color: "#1c324b"
      }
    ]
  };

  const changed = mergeSetup(original, {
    masks: [
      {
        ...adjustMask(mask, "width", 0.625),
        effect: "mosaic"
      },
      original.masks[1]
    ]
  });

  assert.equal(changed.masks[0].effect, "mosaic");
  assert.equal(changed.masks[0].strength, 7);
  assert.equal(changed.masks[0].width, 0.625);
  assert.equal(changed.masks[1], original.masks[1]);

  const next = mergeSetup(changed, {
    masks: changed.masks.slice(1)
  });

  assert.equal(next.maskSource, source);
  assert.equal(next.masks[0].color, "#1c324b");
  assert.equal(mergeSetup(next, {
    masks: []
  }).maskSource, undefined);
});
