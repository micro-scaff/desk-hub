interface IItem {
  name: string;
  folder: string;
}

/**
 * 页面仅获取显示名称和会话标识，原始文件路径由主进程保管。
 */
interface IRenameBatch {
  id: string;
  items: IItem[];
  canUndo: boolean;
}

export type { IRenameBatch as default };
