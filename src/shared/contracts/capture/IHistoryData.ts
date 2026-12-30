/**
 * 从截图历史恢复编辑时使用的 PNG 图片和可选标注草稿。
 */
interface IHistoryData {
  png: Uint8Array;
  draft?: string;
}

export type { IHistoryData as default };
