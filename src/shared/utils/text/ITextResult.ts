/**
 * 文字工具的处理结果，包含可复制的正文、统计摘要及可选的空结果提示。
 */
interface ITextResult {
  output: string;
  summary: string;
  emptyHint?: string;
}

export type { ITextResult as default };
