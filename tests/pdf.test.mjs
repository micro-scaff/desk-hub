import {
  unzipSync
} from "fflate";
import {
  PDFDocument
} from "pdf-lib";

import assert from "node:assert/strict";
import test from "node:test";

import mergeFiles from "@/modules/pdf/merge/services/mergeFiles";
import splitFile from "@/modules/pdf/split/services/splitFile";
import {
  importDocuments,
  openDocument
} from "@/shared/office/services";
import {
  pageNumbers
} from "@/shared/pdf/utils";

import "./helpers/pdfDocuments.mjs";

const task = {
  signal: new AbortController().signal,
  progress: String
};

// 以不同页面宽度作为标记，测试结果重新解析后检查顺序与页数。
async function source(widths) {
  const pdf = await PDFDocument.create();

  for (const width of widths) {
    pdf.addPage([
      width,
      800
    ]);
  }

  return new File([
    await pdf.save()
  ], "原件.pdf", {
    type: "application/pdf"
  });
}

async function inspect(bytes) {
  const pdf = await PDFDocument.load(bytes);

  return pdf.getPages().map(page => {
    return page.getWidth();
  });
}

test("页码范围支持中文标点，保留输入顺序并校验越界", () => {
  assert.deepEqual(pageNumbers("", 2), [
    1,
    2
  ]);
  assert.deepEqual(pageNumbers("4, 2-3，1、3", 4), [
    4,
    2,
    3,
    1
  ]);

  for (const invalid of [
    "0",
    "1-6",
    "3-2",
    "1,,3",
    "1.5"
  ]) {
    assert.throws(() => {
      pageNumbers(invalid, 5);
    });
  }
});

test("PDF 合并保留每份文件的原始页顺序、比例和重复插入的页面", async () => {
  const first = await source([
    300,
    400
  ]);

  const second = await source([
    600
  ]);

  const items = [];

  const error = await importDocuments([
    second,
    first,
    second
  ], "PDF", task, item => {
    items.push(item);
  });

  assert.equal(error, "");

  const result = await mergeFiles(items, task);

  assert.equal(result.name, "原件-合并.pdf");

  assert.notEqual(items[0].id, items[2].id);
  assert.deepEqual(await inspect(result.bytes), [
    600,
    300,
    400,
    600
  ]);
});

test("PDF 拆分既可逐页导出 ZIP，也可指定页码合成新 PDF", async () => {
  const item = await openDocument(await source([
    300,
    400,
    500
  ]), "PDF", task.signal);

  const archive = await splitFile(item, "3,1", true, task);

  assert.equal(archive.name, "原件-拆分.zip");

  const entries = unzipSync(archive.bytes);

  assert.equal(Object.keys(entries).length, 2);
  assert.deepEqual(await inspect(entries["第1页.pdf"]), [
    300
  ]);
  assert.deepEqual(await inspect(entries["第3页.pdf"]), [
    500
  ]);

  const result = await splitFile(item, "3,1", false, task);

  assert.equal(result.name, "原件-拆分.pdf");

  assert.deepEqual(await inspect(result.bytes), [
    500,
    300
  ]);
});

test("损坏文件、非 PDF 文件以及用户主动取消均中止转换", async () => {
  const broken = new File([
    "bad"
  ], "损坏.pdf");

  const wrong = new File([
    ""
  ], "other.csv");

  await assert.rejects(openDocument(broken, "PDF", task.signal), /无法打开/);
  await assert.rejects(openDocument(wrong, "PDF", task.signal), /请选择 PDF/);
  const item = await openDocument(await source([
    433
  ]), "PDF", task.signal);

  await assert.rejects(splitFile(item, "", true, {
    ...task,
    signal: AbortSignal.abort()
  }), {
    name: "AbortError"
  });
});

test("取消 PDF 导入后不读取当前文件之后的文档", async t => {
  const controller = new AbortController();

  const input = await source([
    300
  ]);

  const load = t.mock.fn(() => {
    controller.abort();

    return input.arrayBuffer();
  });

  const first = {
    name: "甲.pdf",
    arrayBuffer: load
  };

  const accept = t.mock.fn();

  await assert.rejects(importDocuments([
    first,
    first
  ], "PDF", {
    ...task,
    signal: controller.signal
  }, accept), {
    name: "AbortError"
  });
  assert.equal(load.mock.callCount(), 1);
  assert.equal(accept.mock.callCount(), 0);
});
