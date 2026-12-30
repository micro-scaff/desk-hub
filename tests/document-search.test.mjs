import assert from "node:assert/strict";
import test from "node:test";

import {
  filterTools
} from "@/shared/contracts/tools";

function search(query, enabled) {
  return filterTools(query, enabled).flatMap(group => {
    return group.ids;
  });
}

test("文档搜索只显示当前工具入口，图片转 PDF 仍可独立搜索", () => {
  const cases = {
    Word: "word",
    "Word 工具": "word",
    PPT: "ppt",
    PowerPoint: "ppt",
    "PowerPoint Tools": "ppt",
    "P d F": "pdf",
    "PDF 工具": "pdf",
    "图片转 PDF": "images-pdf",
    "images-pdf": "images-pdf"
  };

  for (const [
    query,
    id
  ] of Object.entries(cases)) {
    assert.deepEqual(search(query), [
      id
    ], query);
  }

  assert.deepEqual(search("PDF", [
    "images-pdf"
  ]), []);
});

test("文档子功能名、旧编号和旧别名不再匹配工具或分类", () => {
  for (const query of [
    "Word 转图片",
    "word-pdf",
    "PowerPoint 转图",
    "PPT 转 PDF",
    "ppt-images",
    "PDF 合并",
    "pdf-merge",
    "PDF 转 Excel",
    "PDF 转图片",
    "PDF to Images",
    "PDF 转长图",
    "PDF to PNG",
    "PDF Word",
    "PDF 文档"
  ]) {
    assert.deepEqual(search(query), [], query);
  }
});
