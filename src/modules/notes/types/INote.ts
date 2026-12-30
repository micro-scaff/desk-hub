/**
 * 桌面便签的持久化记录，包含正文、纸张颜色、置顶偏好和最近修改时间。
 */
interface INote {
  id: string;
  text: string;
  tone: number;
  pinned: boolean;
  modified: number;
}

export type { INote as default };
