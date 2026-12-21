/** 列表只处理开头一小段，打开文档时再解析全文和读取图片。 */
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
