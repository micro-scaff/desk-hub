/** 验证 Markdown 图片导入的顺序、格式和取消行为。 */
import assert from "node:assert/strict";
import test from "node:test";

import importMarkdownImages from "@/shared/markdown/services/importMarkdownImages";
import markdownImageLimit from "@/shared/markdown/utils/markdownImageLimit";

function image(name, value, type = "image/png") {
  return new File([
    Uint8Array.of(value)
  ], name, {
    type
  });
}

test("多张图片串行保存，失败项不影响其他图片和顺序，Markdown 只写相对路径", async () => {
  const calls = [];

  const result = await importMarkdownImages([
    image("第一张.png", 1),
    image("第二张.jpg", 2, "image/jpeg"),
    image("第三张.webp", 3, "image/webp")
  ], async bytes => {
    assert.ok(bytes instanceof Uint8Array);
    const [
      value
    ] = bytes;

    calls.push(`开始${value}`);
    await Promise.resolve();
    calls.push(`结束${value}`);

    if (value === 2) {
      throw new Error("Error invoking remote method 'markdown:save-image': Error: 图片过大，请缩小后重试。");
    }

    return `images/2026122112000${value}.png`;
  });

  assert.deepEqual(calls, [
    "开始1",
    "结束1",
    "开始2",
    "结束2",
    "开始3",
    "结束3"
  ]);
  assert.equal(result.markdown, "![第一张.png](images/20261221120001.png)\n![第三张.webp](images/20261221120003.png)");
  assert.equal(result.error, "「第二张.jpg」图片过大，请缩小后重试。");
});

test("文件名只保留末段安全文字，拒绝把非文档图片地址或系统路径写入正文和错误提示", async () => {
  const result = await importMarkdownImages([
    image("C:\\Users\\private\\记录[图](1)\n.png", 1),
    image("/Users/private/失败.png", 2),
    image("坏地址.png", 3),
    image("图片.JPEG", 4, "")
  ], async bytes => {
    if (bytes[0] === 2) {
      throw new Error("EACCES /Users/private/folder");
    }

    return bytes[0] === 3 ? "../private/file.png" : `images/2026122112000${bytes[0]}.png`;
  });

  assert.equal(result.markdown, "![记录 图 1 .png](images/20261221120001.png)\n![图片.JPEG](images/20261221120004.png)");
  assert.doesNotMatch(result.error, /private|Users|EACCES/u);
  assert.match(result.error, /失败.png/u);
  assert.match(result.error, /坏地址.png/u);
});

test("不读取过大、空白或格式不符的文件，并保留每个错误", async () => {
  let reads = 0;

  let saves = 0;

  const result = await importMarkdownImages([
    {
      name: "过大.png",
      type: "image/png",
      size: markdownImageLimit + 1,
      async arrayBuffer() {
        reads++;
      }
    },
    new File([], "空.jpg", {
      type: "image/jpeg"
    }),
    image("错误.bmp", 1, "image/bmp")
  ], async () => {
    saves++;
  });

  assert.equal(reads, 0);
  assert.equal(saves, 0);
  assert.equal(result.markdown, "");
  assert.match(result.error, /过大.png/u);
  assert.match(result.error, /空.jpg/u);
  assert.match(result.error, /错误.bmp/u);
});

test("离开编辑器后停止保存批次中的后续图片", async () => {
  const task = new AbortController();

  const saved = [];

  await importMarkdownImages([
    image("一.png", 1),
    image("二.png", 2)
  ], async bytes => {
    saved.push(bytes[0]);
    task.abort();

    return "images/20261221120001.png";
  }, task.signal);
  assert.deepEqual(saved, [
    1
  ]);
});

test("不接受保存服务返回的非标准图片路径", async () => {
  const result = await importMarkdownImages([
    image("计划.png", 1)
  ], async () => {
    return "imges/20261221120001.png";
  });

  assert.equal(result.markdown, "");
  assert.match(result.error, /图片路径无效/);
});
