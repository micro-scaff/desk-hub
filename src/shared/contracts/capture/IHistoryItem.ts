/**
 * 供截图历史列表使用的图片信息，不向渲染进程暴露本机路径。
 * @property saved 已在应用的历史目录保留独立副本。
 * @property editable 当前会话内可恢复标注的副本。
 */
interface IHistoryItem {
  id: string;
  created: number;
  width: number;
  height: number;
  editable: boolean;
  saved: boolean;
}

export type { IHistoryItem as default };
