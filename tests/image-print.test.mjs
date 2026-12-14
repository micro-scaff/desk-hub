import sharp from "sharp";
import {
  PDFDocument as PdfDocument
} from "pdf-lib";

import test from "node:test";
import assert from "node:assert/strict";

import {
  canvasPage,
  createSurface
} from "@/shared/utils/image";
import {
  framePortrait,
  printSheet
} from "@/modules/id-photo/utils";

test("证件照缩放保持纵横比，平移按输出尺寸计算，6 寸排版不会遮住照片", t => {
  const calls = [];

  t.after(() => {
    delete globalThis.document;
  });

  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      createElement() {
        return {
          getContext() {
            return {
              fillRect: t.mock.fn(),
              strokeRect: t.mock.fn(),
              drawImage(...args) {
                calls.push(args);
              }
            };
          }
        };
      }
    }
  });

  const source = {
    width: 320,
    height: 400
  };

  const frame = framePortrait(source, {
    size: "custom",
    width: 200,
    height: 300,
    scale: 100,
    x: 10,
    y: -10,
    color: "#fff"
  });

  const [
    draw
  ] = calls;

  assert.equal(draw[0], source);
  assert.equal(draw[1], 0);
  assert.equal(draw[2], -30);
  assert.equal(draw[3], 240);
  assert.equal(draw[4], 300);
  calls.length = 0;
  const sheet = printSheet({
    ...frame,
    width: 295,
    height: 413
  });

  assert.equal(sheet.width, 1800);
  assert.equal(sheet.height, 1200);
  assert.equal(calls.length, 10);

  for (const [
    photo,
    x,
    y
  ] of calls) {
    assert.ok(x >= 0 && x + photo.width <= sheet.width);
    assert.ok(y >= 0 && y + photo.height <= sheet.height);
  }

  assert.throws(() => {
    printSheet({
      width: 1800,
      height: 1200
    });
  }, /相纸/);
  assert.throws(() => {
    createSurface(9000, 5000);
  }, /过大/);
  assert.throws(() => {
    framePortrait(source, {
      size: "custom",
      width: 0,
      height: 100
    });
  }, /整数像素/);
});

test("A4 和 6 寸 PDF 均为单页，纸张尺寸按毫米换算", async () => {
  const jpeg = await sharp({
    create: {
      width: 12,
      height: 16,
      channels: 3,
      background: "white"
    }
  }).
      jpeg().
      toBuffer();

  const surface = {
    toBlob(done, type) {
      assert.equal(type, "image/jpeg");
      done(new Blob([
        jpeg
      ]));
    }
  };

  await Promise.all([
    [
      210,
      297
    ],
    [
      152.4,
      101.6
    ]
  ].map(async ([
    width,
    height
  ]) => {
    const bytes = await canvasPage(surface, width, height);

    const pdf = await PdfDocument.load(bytes);

    const [
      page
    ] = pdf.getPages();

    assert.equal(pdf.getPageCount(), 1);
    assert.ok(Math.abs((page.getWidth() * 25.4) / 72 - width) < 0.001);
    assert.ok(Math.abs((page.getHeight() * 25.4) / 72 - height) < 0.001);
  }));
});
