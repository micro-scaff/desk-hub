/**
 * 校验分段 ZIP 的写入顺序、字节完整性、主动让出事件循环和取消行为。
 */
import {
  unzipSync
} from "fflate";

import assert from "node:assert/strict";
import test from "node:test";

import createZip from "@/shared/utils/createZip";

test("无压缩 ZIP 写入后可回收输入缓冲区，分段合并保持中文名、顺序和字节", async t => {
  const read = t.mock.method(Blob.prototype, "arrayBuffer");

  const archive = await createZip();

  const bytes = new Uint8Array(3 * 1024 * 1024 + 35).fill(37);

  const view = bytes.subarray(11, -8);

  const expected = new Uint8Array(view);

  await archive.add("第2页.pdf", view);
  bytes.fill(0);
  await archive.add("空白页.png", new Uint8Array());
  await archive.add("第1页.pdf", expected.subarray(0, 11));
  const data = await archive.finish();

  assert.ok(read.mock.callCount() > 1);
  assert.equal(new DataView(data.buffer).getUint16(8, true), 0);
  const files = unzipSync(data);

  assert.deepEqual(Object.keys(files), [
    "第2页.pdf",
    "空白页.png",
    "第1页.pdf"
  ]);
  assert.deepEqual(files["第2页.pdf"], expected);
  assert.deepEqual(files["第1页.pdf"], expected.subarray(0, 11));
  assert.equal(files["空白页.png"].byteLength, 0);
});

test("单个大文件写入期间可以取消，后续分段和最终目录不再写入", async t => {
  const controller = new AbortController();

  const archive = await createZip(controller.signal);

  const bytes = new Uint8Array(3 * 1024 * 1024);

  const slice = t.mock.method(bytes, "subarray");

  let now = 0;

  t.mock.method(performance, "now", () => {
    now += 10;

    return now;
  });
  const adding = archive.add("图片.jpg", bytes);

  controller.abort();
  await assert.rejects(adding, {
    name: "AbortError"
  });
  assert.equal(slice.mock.callCount(), 1);
  await assert.rejects(archive.finish(), {
    name: "AbortError"
  });
});

test("等待 ZIP 最终字节时取消，不再继续合并下一块", async t => {
  const controller = new AbortController();

  const archive = await createZip(controller.signal);

  await archive.add("文档.pdf", new Uint8Array(2 * 1024 * 1024));
  const read = t.mock.method(Blob.prototype, "arrayBuffer");

  const saving = archive.finish();

  controller.abort();
  await assert.rejects(saving, {
    name: "AbortError"
  });
  assert.equal(read.mock.callCount(), 1);
});

test("扫描空队列始终优先报错，图片和 PDF 都不会创建压缩包", async () => {
  const {
    default: exportScans
  } = await import("@/modules/scan/utils/exportScans");

  const controller = new AbortController();

  const options = {
    count: 0,
    format: "png",
    signal: controller.signal,
    render: assert.fail
  };

  await assert.rejects(exportScans(options), /请先添加需要扫描的图片/u);
  controller.abort();
  await assert.rejects(exportScans({
    ...options,
    format: "pdf"
  }), /请先添加需要扫描的图片/u);
});
