import {
  unzipSync
} from "fflate";
import {
  degrees,
  PDFDocument
} from "pdf-lib";

import assert from "node:assert/strict";
import test from "node:test";

import mergeFiles from "@/modules/pdf/merge/services/mergeFiles";
import {
  loadPdf
} from "@/modules/pdf/services";
import splitFile from "@/modules/pdf/split/services/splitFile";
import {
  rotatePages
} from "@/modules/pdf/utils";
import visiblePageBox from "@/modules/pdf/watermark/utils/visiblePageBox";
import {
  openDocument
} from "@/shared/office/services";
import pageNumbers from "@/shared/pdf/utils/pageNumbers";

import "./helpers/pdfDocuments.mjs";

const task = {
  signal: new AbortController().signal,
  progress: String
};

test("旋转页水印按实际可见区域定位，裁剪框完全越界时使用纸张范围", async () => {
  const pdf = await PDFDocument.create();

  const page = pdf.addPage();

  page.setMediaBox(10, 20, 260, 440);
  page.setRotation(degrees(90));
  page.setCropBox(-100, 60, 340, 480);
  assert.deepEqual(visiblePageBox(page), {
    x: 10,
    y: 60,
    width: 230,
    height: 400
  });
  page.setCropBox(250, 420, -200, -320);
  assert.deepEqual(visiblePageBox(page), {
    x: 50,
    y: 100,
    width: 200,
    height: 320
  });
  page.setCropBox(400, 500, 240, 400);
  assert.deepEqual(visiblePageBox(page), page.getMediaBox());
});

async function sample() {
  const pdf = await PDFDocument.create();

  for (const angle of [
    90,
    0,
    270
  ]) {
    const page = pdf.addPage([
      240,
      400
    ]);

    page.drawText("DeskHub");
    page.setRotation(degrees(angle));
  }

  return new File([
    await pdf.save()
  ], "测试.pdf", {
    type: "application/pdf"
  });
}

async function angles(bytes) {
  const pdf = await PDFDocument.load(bytes);

  return pdf.getPages().map(page => {
    assert.ok(page.node.Contents());

    return page.getRotation().angle;
  });
}

test("PDF 旋转按源页叠加且复位保留原始角度，文件本身不变", async () => {
  const source = await openDocument(await sample(), "PDF", task.signal);

  const changed = rotatePages(source, pageNumbers("1-2,2", 3), -1);

  const reset = rotatePages(changed, [
    1
  ], 0);

  assert.deepEqual(changed.pageTurns, {
    1: 3,
    2: 3
  });
  assert.deepEqual(reset.pageTurns, {
    2: 3
  });
  const doc = await loadPdf(reset.file, reset.pageTurns);

  assert.deepEqual(await angles(await doc.save()), [
    90,
    270,
    270
  ]);
  assert.deepEqual(await angles(await source.file.arrayBuffer()), [
    90,
    0,
    270
  ]);
});

test("拆分按指定顺序或逐页压缩，旋转均使用原页码", async () => {
  const source = await openDocument(await sample(), "PDF", task.signal);

  const item = rotatePages(source, [
    3
  ], 1);

  const merged = await splitFile(item, "3,1", false, task);

  const zipped = await splitFile(item, "3,1", true, task);

  const files = unzipSync(zipped.bytes);

  assert.deepEqual(await angles(merged.bytes), [
    0,
    90
  ]);
  assert.deepEqual(await angles(files["第3页.pdf"]), [
    0
  ]);
  assert.deepEqual(await angles(files["第1页.pdf"]), [
    90
  ]);
});

test("重复导入同一 PDF 后分别整份和单页旋转，重排后独立导出", async () => {
  const file = await sample();

  const a = await openDocument(file, "PDF", task.signal);

  const b = await openDocument(file, "PDF", task.signal);

  const first = rotatePages(a, pageNumbers("", a.pages), 1);

  const second = rotatePages(b, [
    2
  ], -1);

  const result = await mergeFiles([
    second,
    first
  ], task);

  assert.deepEqual(await angles(result.bytes), [
    90,
    270,
    270,
    180,
    90,
    0
  ]);
});
