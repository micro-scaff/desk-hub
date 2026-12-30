/**
 * 截取 Markdown 正文开头并简化格式标记，供列表快速显示。
 * @param text 完整的 Markdown 原文。
 * @returns 合并空白并带图片占位符的摘要，无有效内容时返回查看提示。
 */
export default function markdownSummary(text: string): string {
  const value = text.trimStart().slice(0, 360).
      replaceAll(/!\[[^\]\n]*\]\([^\n)]*\)/g, "〔图片〕").
      replaceAll(/\[([^\]\n]+)\]\([^\n)]*\)/g, "$1").
      replaceAll(/^[ \t]*[-*+] +\[x\] +/gim, "✓ ").
      replaceAll(/^[ \t]*[-*+] +\[ \] +/gm, "○ ").
      replaceAll(/^[ \t]*(?:#{1,6} +|> *|[-*+] +|\d+\. +)/gm, "").
      replaceAll(/\*\*|__|~~|`/g, "").
      replaceAll(/\s+/g, " ").
      replaceAll(/〔图片〕(?: 〔图片〕)+/g, "〔多张图片〕").trim();

  return value || "查看详情";
}
