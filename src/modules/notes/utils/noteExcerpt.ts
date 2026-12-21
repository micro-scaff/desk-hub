import markdownSummary from "@/shared/markdown/utils/markdownSummary";

/** 默认只显示摘要，搜索仍覆盖原文全文，包括长便签末尾和图片文件名。 */
export default function noteExcerpt(text: string, keyword: string): string {
  if (!text.trim()) {
    return keyword ? "" : "空白便签";
  }

  const summary = markdownSummary(text);

  if (!keyword || summary.toLowerCase().includes(keyword)) {
    return summary;
  }

  const index = text.toLowerCase().indexOf(keyword);

  if (index === -1) {
    return "";
  }

  const start = Math.max(0, index - 60);

  const source = text.slice(start, index + keyword.length + 180);

  const excerpt = markdownSummary(source);

  return (start ? "…" : "") + (excerpt.toLowerCase().includes(keyword) ? excerpt : source);
}
