/** 独立编号允许把同一份文件连续插入多次，排序和移除时也能区分它们。 */
interface IQueueItem {
  turns?: number;
  pageTurns?: Record<number, number>;
  id: string;
  file: File;
  pages: number;
}

export type { IQueueItem as default };
