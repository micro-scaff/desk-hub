/**
 * 验证图片转 PDF 的导入校验、异步取消、方向和资源释放。
 */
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

test("系统未提供媒体类型时按文件头识别图片，伪装成支持格式的文件仍被拒绝", async t => {
  const {
    decode
  } = setup(t);

  const {
    signal
  } = new AbortController();

  const source = await png(12, 20);

  const bytes = new Uint8Array(await source.arrayBuffer());

  const original = new File([
    bytes
  ], "原始.PNG");

  const images = await readImages([
    original,
    new File([
      await sharp(bytes).webp().toBuffer()
    ], "文件.webp"),
    new File([
      await sharp(bytes).jpeg().toBuffer()
    ], "照片.jpg")
  ], signal);

  assert.deepEqual(images.map(item => {
    return item.file.type;
  }), [
    "image/png",
    "image/webp",
    "image/jpeg"
  ]);
  assert.equal(images[0].file.name, original.name);
  assert.equal(images[0].file.lastModified, original.lastModified);
  assert.deepEqual(new Uint8Array(await images[0].file.arrayBuffer()), bytes);
  const gif = await sharp(bytes).gif().toBuffer();

  await assert.rejects(readImages([
    new File([
      gif
    ], "假图片.png")
  ], signal), /PNG/);
  assert.equal(decode.mock.callCount(), 3);
});

test("图片转 PDF 在等待文件头时取消，不再启动解码", async t => {
  const {
    decode
  } = setup(t);

  const controller = new AbortController();

  const file = new File([
    await png(12, 20)
  ], "照片.png");

  const pending = readImages([
    file
  ], controller.signal);

  controller.abort();
  await assert.rejects(pending, {
    name: "AbortError"
  });
  assert.equal(decode.mock.callCount(), 0);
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
