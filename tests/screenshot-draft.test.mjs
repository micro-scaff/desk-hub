import assert from "node:assert/strict";
import test from "node:test";

import {
  encodeExcel,
  decodeExcel
} from "@/app/main/transfer/excel";
import planImport from "@/app/main/transfer/planImport";
import {
  defaultSettings
} from "@/settings/schema";
import draft from "@/shared/capture/utils/output/draft";
import webLink from "@/shared/contracts/capture/webLink";

import editWorkbook from "./helpers/editWorkbook.mjs";

test("副本剔除框外的文本，按选区平移，并保留旋转后进入选区的标注", async () => {
  const text = {
    tool: "text",
    text: "secret",
    points: [
      {
        x: 0,
        y: 0
      }
    ],
    lineWidth: 2
  };

  const mark = {
    tool: "line",
    points: [
      {
        x: 130,
        y: 120
      },
      {
        x: 190,
        y: 120
      }
    ],
    lineWidth: 3
  };

  const shape = {
    tool: "rectangle",
    points: [
      {
        x: 40,
        y: 80
      },
      {
        x: 170,
        y: 90
      }
    ],
    lineWidth: 3,
    angle: 90
  };

  const raw = draft.pack([
    text,
    mark,
    shape
  ], {
    x: 100,
    y: 100,
    width: 100,
    height: 100
  });

  assert.ok(!raw.includes("secret"));
  const [
    line,
    rect
  ] = await draft.unpack(raw);

  assert.deepEqual(line.points, [
    {
      x: 30,
      y: 20
    },
    {
      x: 90,
      y: 20
    }
  ]);
  assert.equal(rect.angle, 90);
  await assert.rejects(draft.unpack("[{\"tool\":\"pen\"}]"));
});
test("识码链接只允许显式打开 http(s)，拒绝系统协议、换行与内嵌账号", () => {
  assert.equal(webLink("https://example.org/测试"), "https://example.org/%E6%B5%8B%E8%AF%95");

  for (const value of [
    "file:///dir",
    "data:text/html,hi",
    "javascript:alert(1)",
    "https://abc@host",
    "http://a\nb",
    "desk://app",
    null
  ]) {
    assert.equal(webLink(value), undefined);
  }
});
test("Excel 保留笔尖和调色板，导入旧 Excel 不会抹掉本机标注设置，未知画笔被拒绝", async () => {
  const base = {
    settings: defaultSettings(true),
    tasks: [],
    calendar: [],
    pets: null,
    notes: []
  };

  const annotation = {
    name: "日常",
    colors: [
      "#11aa33ff"
    ],
    nibs: [
      1,
      2,
      5
    ],
    brushes: {
      arrow: {
        color: "#11aa33ff",
        width: 2
      }
    }
  };

  const current = {
    ...base,
    settings: {
      ...base.settings,
      annotation
    }
  };

  const file = await encodeExcel(current);

  assert.deepEqual(await decodeExcel(file), current);
  const legacy = await decodeExcel(await encodeExcel(base));

  assert.deepEqual(planImport(current, legacy, "旧.xlsx", true).next.settings.annotation, annotation);
  await assert.rejects(async () => {
    const invalid = await editWorkbook(file, book => {
      book.getWorksheet("应用设置").eachRow((row, index) => {
        if (index > 2 && typeof row.getCell(3).value === "string") {
          row.getCell(3).value = row.getCell(3).value.replace("/brushes/arrow", "/brushes/bad-key");
        }
      });
    });

    await decodeExcel(invalid);
  });
});
test("多处遮挡共用同一份副本素材，重新打开仍是可编辑的图片遮挡", async t => {
  let closed = 0;

  class MockCanvas {
    toDataURL() {
      return "data:image/png;base64,QUJD";
    }

    getContext() {
      return {
        drawImage(image) {
          assert.equal(image.width, 10);
        }
      };
    }
  }
  const globals = {
    HTMLCanvasElement: MockCanvas,
    document: {
      createElement: () => {
        return new MockCanvas();
      }
    },
    createImageBitmap: async () => {
      return {
        width: 10,
        height: 8,
        close() {
          closed++;
        }
      };
    }
  };

  for (const [
    key,
    value
  ] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);

    Object.defineProperty(globalThis, key, {
      configurable: true,
      value
    });
    t.after(() => {
      if (before) {
        Object.defineProperty(globalThis, key, before);
      } else {
        Reflect.deleteProperty(globalThis, key);
      }
    });
  }

  const box = {
    x: 0,
    y: 0,
    width: 60,
    height: 60
  };

  const mark = {
    tool: {
      cover: new MockCanvas()
    },
    points: [
      {
        x: 2,
        y: 2
      },
      {
        x: 30,
        y: 20
      }
    ],
    lineWidth: 1
  };

  const raw = draft.pack([
    mark,
    mark
  ], box);

  assert.equal(raw.split("base64").length, 2);
  const [
    first,
    second
  ] = await draft.unpack(raw);

  assert.equal(closed, 1);
  assert.equal(first.tool.cover.width, 10);
  assert.equal(first.tool.cover, second.tool.cover);
  await assert.rejects(draft.unpack("[{\"tool\":{\"cover\":{\"canvasId\":9}}}]"));
});
