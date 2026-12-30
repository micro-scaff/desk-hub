/**
 * 图片或 PDF 在导出队列中的独立条目，保留文件、总页数和手动旋转信息。
 */
interface IQueueItem {
  turns?: number;
  pageTurns?: Record<number, number>;
  id: string;
  file: File;
  pages: number;
}

export type { IQueueItem as default };
