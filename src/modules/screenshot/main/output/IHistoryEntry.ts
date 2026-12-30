import type IHistoryItem from "@/shared/contracts/capture/IHistoryItem";

/**
 * 主进程的截图历史记录，内存记录和可编辑副本直接保存图片数据。
 * @property size 该条图片和标注的字节数。
 */
interface IHistoryEntry extends IHistoryItem {
  size: number;
  png?: Uint8Array;
  draft?: string;
}

export type { IHistoryEntry as default };
