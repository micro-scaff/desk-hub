/**
 * 供截图历史列表使用的图片信息，不向渲染进程暴露本机路径。
 * @property saved 图片已保存到用户选择的目录，历史仅记录其位置。
 * @property cached 图片仅保存在可清理的本机缓存中。
 * @property editable 当前会话内可恢复标注的副本。
 */
interface IHistoryItem {
  id: string;
  created: number;
  width: number;
  height: number;
  editable: boolean;
  saved: boolean;
  cached: boolean;
}

export type { IHistoryItem as default };
