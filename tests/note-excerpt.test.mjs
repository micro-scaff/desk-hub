import assert from "node:assert/strict";
import test from "node:test";

import noteExcerpt from "@/modules/notes/utils/noteExcerpt";

test("旧便签仍显示纯文本，空白提示不参与搜索", () => {
  assert.equal(noteExcerpt("买牛奶\n还书", ""), "买牛奶 还书");
  assert.equal(noteExcerpt(" ".repeat(3), ""), "空白便签");
  assert.equal(noteExcerpt(" ".repeat(3), "空白"), "");
  assert.equal(noteExcerpt("2026 年的计划", "明年"), "");
});

test("卡片隐藏 Markdown 标记和图片路径，可按显示文字或图片文件名搜索", () => {
  const text = "## **项目**进度\n- [x] 完成\n![方案.jpg](images/20261221121212.png)";

  const summary = "项目进度 ✓ 完成 〔图片〕";

  assert.equal(noteExcerpt(text, ""), summary);
  assert.equal(noteExcerpt(text, "项目进度"), summary);
  assert.match(noteExcerpt(text, "方案.jpg"), /方案\.jpg/);
});

test("长便签搜索展示匹配处附近的文字并保留原始大小写", () => {
  const text = `${"前文".repeat(900)}\n## **DeskHub** 测试\n- 记录结果`;

  const result = noteExcerpt(text, "deskhub");

  assert.ok(result.length < 140);
  assert.match(result, /DeskHub 测试 记录结果/);
  assert.doesNotMatch(result, /\*\*|##/);
});
