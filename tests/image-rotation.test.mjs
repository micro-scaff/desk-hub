import assert from "node:assert/strict";
import test from "node:test";

import nextTurns from "@/shared/utils/image/nextTurns";
import rotateItems from "@/shared/utils/image/rotateItems";
import decodeImage from "@/shared/utils/image/decodeImage";
import stitch from "@/modules/stitch/utils/stitch";

test("同名图片独立旋转，重排和批量增量保留方向差，复位不改变原文件", () => {
  const file = new Blob();

  const items = [
    {
      id: "a",
      file
    },
    {
      id: "b",
      file
    }
  ];

  const rotated = rotateItems(items, -1, "a");

  assert.equal(rotated[0].turns, 3);
  assert.equal(rotated[1], items[1]);
  assert.equal(items[0].turns, undefined);
  const batch = rotateItems(rotated.toReversed(), 1);

  assert.equal(batch[0].turns, 1);
  assert.equal(batch[1].turns, 0);
  assert.ok(rotateItems(batch, 0).every(item => {
    return item.turns === 0 && item.file === file;
  }));
  assert.equal(nextTurns(1, -1), 0);
});

function mockCanvas(t) {
  const actions = [];

  const context = {
    fillRect: t.mock.fn(),
    save() {
      actions.push("save");
    },
    restore() {
      actions.push("restore");
    },
    translate(x, y) {
      actions.push([
        x,
        y
      ]);
    },
    rotate(angle) {
      actions.push(angle);
    },
    drawImage(_image, ...args) {
      actions.push(args);
    }
  };

  t.after(() => {
    delete globalThis.document;
    delete globalThis.createImageBitmap;
  });
  Object.defineProperties(globalThis, {
    document: {
      configurable: true,
      value: {
        createElement: () => {
          return {
            getContext: () => {
              return context;
            }
          };
        }
      }
    },
    createImageBitmap: {
      configurable: true,
      value: async blob => {
        return {
          ...blob,
          close() {
            actions.push("close");
          }
        };
      }
    }
  });

  return actions;
}

test("左旋交换画布宽高，以中心绘制并在后续水印处理前还原坐标", async t => {
  const actions = mockCanvas(t);

  const canvas = await decodeImage({
    width: 120,
    height: 80
  }, 3);

  assert.equal(canvas.width, 80);
  assert.equal(canvas.height, 120);
  assert.deepEqual(actions, [
    "save",
    [
      40,
      60
    ],
    Math.PI * 1.5,
    [
      -60,
      -40,
      120,
      80
    ],
    "restore",
    "close"
  ]);
});

test("旋转单张后按新比例纵向拼接，后一张不继承旋转", async t => {
  const actions = mockCanvas(t);

  const blob = {
    width: 120,
    height: 80
  };

  const source = {
    ...blob,
    blob
  };

  const canvas = await stitch([
    {
      ...source,
      turns: 1
    },
    source
  ], {
    direction: "vertical",
    scale: 100,
    gap: 5,
    background: "#fff",
    columns: 2
  }, new AbortController().signal);

  assert.equal(canvas.width, 120);
  assert.equal(canvas.height, 265);
  assert.deepEqual(actions, [
    "save",
    [
      60,
      90
    ],
    Math.PI / 2,
    [
      -90,
      -60,
      180,
      120
    ],
    "restore",
    "close",
    [
      0,
      185,
      120,
      80
    ],
    "close"
  ]);
});
