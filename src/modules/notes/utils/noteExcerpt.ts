import markdownSummary from "@/shared/markdown/utils/markdownSummary";

/**
 * 提取便签摘要，关键词落在开头摘要以外时改为截取命中位置附近的正文。
 * @param text 完整的便签 Markdown 原文。
 * @param keyword 已去除首尾空白并转为小写的搜索词。
 * @returns 用于列表的摘要，搜索未命中时返回空字符串。
 */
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
