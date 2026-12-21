import assert from "node:assert/strict";
import test from "node:test";

import markdownSummary from "@/shared/markdown/utils/markdownSummary";

test("日程、便签和待办摘要简化标题、清单和链接，隐藏图片路径", () => {
  const text = "## 开会\n- [x] **方案**\n- [ ] [日期](https://example.com)\n![日程.png](images/20261221000000.png)";

  assert.equal(markdownSummary(text), "开会 ✓ 方案 ○ 日期 〔图片〕");
  assert.equal(markdownSummary("![图](images/20261221000000.png)"), "〔图片〕");
  assert.equal(markdownSummary("![图](images/20261221000000.png)\n![图](images/20261221000001.png)"), "〔多张图片〕");
  assert.equal(markdownSummary("正文".repeat(10_000)).length, 360);
  assert.equal(markdownSummary("  #2314"), "#2314");
});
