/** 每条便签仅保存正文、纸张颜色与窗口置顶偏好。 */
interface INote {
  id: string;
  text: string;
  tone: number;
  pinned: boolean;
  modified: number;
}

export type { INote as default };
