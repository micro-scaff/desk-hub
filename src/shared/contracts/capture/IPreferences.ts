/**
 * 跨截图会话保存的调色板、常用笔尖和各类画笔样式。
 */
interface IPreferences {
  name: string;
  colors: string[];
  nibs: number[];
  brushes: Record<string, { color: string;
width: number; }>;
}

export type { IPreferences as default };
