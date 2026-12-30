import {
  PDFDocument as PdfDocument,
  PDFImage as PdfImage,
  PageSizes
} from "pdf-lib";
import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

import addImage from "@/modules/images-pdf/services/addImage";
import readImages from "@/modules/images-pdf/services/readImages";

async function png(width, height) {
  const bytes = await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: "#12345680"
    }
  }).png().toBuffer();

  return new File([
    bytes
  ], "同名.png", {
    type: "image/png"
  });
}

function setup(t, close = t.mock.fn()) {
  const decode = t.mock.fn(async file => {
    const metadata = await sharp(await file.arrayBuffer()).metadata();

    return {
      width: metadata.width,
      height: metadata.height,
      close
    };
  });

  Object.assign(globalThis, {
    createImageBitmap: decode
  });
  t.after(() => {
    delete globalThis.createImageBitmap;
    delete globalThis.document;
  });

  return {
    decode,
    close
  };
}

test("图片转 PDF 按顺序校验，同名文件独立，损坏或超限时拒绝整批并释放位图", async t => {
  const {
    decode, close
  } = setup(t);

  const {
    signal
  } = new AbortController();

  const first = await png(10, 20);

  const last = await png(20, 10);

  const broken = new File([
    "损坏"
  ], "坏图.png", {
    type: "image/png"
  });

  await assert.rejects(readImages([
    first,
    broken,
    last
  ], signal), /坏图.png/);
  assert.equal(decode.mock.callCount(), 2);
  assert.equal(close.mock.callCount(), 1);
  await assert.rejects(readImages([
    await png(16_385, 1)
  ], signal), /分辨率过高/);
  assert.equal(close.mock.callCount(), 2);

  const items = await readImages([
    first,
    last
  ], signal);

  assert.notEqual(items[0].id, items[1].id);
  assert.equal(items[0].file, first);
  assert.equal(items[1].file, last);
  assert.equal(close.mock.callCount(), 4);
});

test("图片转 PDF 在解码期间取消，释放当前位图并跳过后续图片", async t => {
  const task = new AbortController();

  const {
    decode
  } = setup(t, () => {
    task.abort();
  });

  const file = await png(10, 20);

  await assert.rejects(readImages([
    file,
    file
  ], task.signal), {
    name: "AbortError"
  });
  assert.equal(decode.mock.callCount(), 1);
});

test("图片转 PDF 在保存前逐页嵌入并释放临时画布，旋转方向决定纸张尺寸", async t => {
  setup(t);
  const embedded = t.mock.method(PdfImage.prototype, "embed");

  const source = await png(12, 20);

  const rotated = await png(20, 12);

  const pdf = await PdfDocument.create();

  const task = new AbortController();

  const canvas = {
    getContext() {
      return {
        save: t.mock.fn(),
        restore: t.mock.fn(),
        translate: t.mock.fn(),
        rotate: t.mock.fn(),
        drawImage: t.mock.fn()
      };
    },
    toBlob(done, type) {
      assert.equal(type, "image/png");
      done(canvas.width > canvas.height ? rotated : source);
    }
  };

  Object.assign(globalThis, {
    document: {
      createElement() {
        return canvas;
      }
    }
  });
  await addImage(pdf, source, true, 1, task.signal);
  assert.equal(canvas.width, 0);
  assert.equal(embedded.mock.callCount(), 1);
  await addImage(pdf, source, false, 0, task.signal);
  assert.equal(canvas.width, 0);
  assert.equal(embedded.mock.callCount(), 2);

  canvas.toBlob = done => {
    task.abort();
    done(source);
  };

  await assert.rejects(addImage(pdf, source, true, 0, task.signal), {
    name: "AbortError"
  });
  assert.equal(canvas.width, 0);
  assert.equal(embedded.mock.callCount(), 2);
  const result = await PdfDocument.load(await pdf.save());

  assert.equal(result.getPageCount(), 2);
  assert.deepEqual(result.getPage(0).getSize(), {
    width: PageSizes.A4[1],
    height: PageSizes.A4[0]
  });
  assert.deepEqual(result.getPage(1).getSize(), {
    width: 9,
    height: 15
  });
});
