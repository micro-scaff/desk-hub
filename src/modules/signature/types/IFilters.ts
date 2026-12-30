/**
 * 分离笔迹的亮度阈值、替换墨色和裁边开关，墨色留空时保留原色。
 */
interface IFilters {
  threshold: number;
  ink: string;
  trim: boolean;
}

export type { IFilters as default };
