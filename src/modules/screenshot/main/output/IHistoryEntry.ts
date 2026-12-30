import type IHistoryItem from "@/shared/contracts/capture/IHistoryItem";

/**
 * 主进程使用的历史记录，只有外部引用包含路径和摘要，只有可编辑副本保留原始数据。
 * @property size 该条图片和标注的字节数。
 */
interface IHistoryEntry extends IHistoryItem {
  size: number;
  path?: string;
  digest?: string;
  png?: Uint8Array;
  draft?: string;
}

export type { IHistoryEntry as default };
