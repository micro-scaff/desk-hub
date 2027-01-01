/**
 * 验证扫描裁剪与输出的几何变换和文件内容。
 */
import {
  unzipSync
} from "fflate";
import {
  PDFDocument as PdfDocument,
  PageSizes
} from "pdf-lib";
import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

import fullCorners from "@/modules/scan/utils/fullCorners";
import scanDefaults from "@/modules/scan/utils/scanDefaults";
import exportScans from "@/modules/scan/utils/exportScans";
import moveScanCorner from "@/modules/scan/utils/moveScanCorner";
import scanSettings from "@/modules/scan/utils/scanSettings";
import toSourceOffset from "@/modules/scan/utils/toSourceOffset";

test("四种旋转角度下的拖动位移均映射回原图", () => {
  const offsets = [
    [
      2,
      3
    ],
    [
      3,
      -2
    ],
    [
      -2,
      -3
    ],
    [
      -3,
      2
    ]
  ];

  for (const [
    turns,
    [
      x,
      y
    ]
  ] of offsets.entries()) {
    assert.deepEqual(toSourceOffset(2, 3, turns), {
      x,
      y
    });
    const delta = toSourceOffset(1, 0, turns);

    assert.equal(Math.abs(delta.x), turns % 2 === 0 ? 1 : 0);
    assert.equal(Math.abs(delta.y), turns % 2 === 0 ? 0 : 1);
  }
});

test("手调四角会限制边界并阻止交叉，裁纸开关不丢失已调整的范围", () => {
  const corners = moveScanCorner(fullCorners, 0, -0.2, 0.1);

  assert.deepEqual(corners[0], {
    x: 0,
    y: 0.1
  });
  assert.equal(moveScanCorner(corners, 2, 0, 0), corners);

  const page = {
    crop: false,
    options: {
      ...scanDefaults,
      corners
    }
  };

  assert.equal(scanSettings(page).corners, null);
  page.crop = true;
  assert.equal(scanSettings(page).corners, corners);
  assert.equal(fullCorners[0].y, 0);
});

function canvas(bytes, mime = "image/jpeg") {
  return {
    width: 10,
    toBlob(done, type) {
      assert.equal(type, mime);
      done(new Blob([
        bytes
      ]));
    }
  };
}

test("多页以三位页码压缩为 ZIP，逐页编码后立即释放画布", async () => {
  const surfaces = [
    canvas("first", "image/png"),
    canvas("second", "image/png")
  ];

  const data = await exportScans({
    format: "png",
    count: 2,
    signal: new AbortController().signal,
    render(index) {
      if (index > 0) {
        assert.equal(surfaces[index - 1].width, 0);
      }

      return surfaces[index];
    }
  });

  const files = unzipSync(data);

  assert.deepEqual(Object.keys(files), [
    "扫描件-001.png",
    "扫描件-002.png"
  ]);
  assert.equal(new TextDecoder().decode(files["扫描件-002.png"]), "second");
  assert.equal(surfaces[1].width, 0);
});

test("单张 JPG 直接保存，取消导出不会继续编码其他页", async () => {
  const controller = new AbortController();

  const job = {
    format: "jpg",
    count: 1,
    signal: controller.signal,
    render() {
      return canvas("single");
    }
  };

  assert.equal(new TextDecoder().decode(await exportScans(job)), "single");

  const source = canvas("first");

  await assert.rejects(exportScans({
    ...job,
    count: 3,
    render(index) {
      assert.equal(index, 0);
      controller.abort();

      return source;
    }
  }), {
    name: "AbortError"
  });
  assert.equal(source.width, 0);
});

test("横竖照片按列表顺序生成一份多页 A4 PDF", async () => {
  const data = await exportScans({
    format: "pdf",
    count: 2,
    signal: new AbortController().signal,
    async render(index) {
      const bytes = await sharp({
        create: {
          width: index === 0 ? 10 : 30,
          height: 20,
          channels: 3,
          background: "white"
        }
      }).jpeg().toBuffer();

      return canvas(bytes);
    }
  });

  const document = await PdfDocument.load(data);

  assert.equal(document.getPageCount(), 2);
  assert.equal(document.getPage(0).getWidth(), PageSizes.A4[0]);
  assert.equal(document.getPage(1).getWidth(), PageSizes.A4[1]);
});
