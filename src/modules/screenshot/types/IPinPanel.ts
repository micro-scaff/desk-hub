import type TPinBackground from "./TPinBackground";

/**
 * 贴图管理面板使用的分组、窗口摘要、默认背景和本机存档清单。
 */
interface IPinPanel {
  groups: string[];
  solo: boolean;
  background: TPinBackground;
  archives: Array<{
    id: string;
    name: string;
    saved: number;
  }>;
  pins: Array<{
    id: number;
    label: string;
    group: string;
    selected: boolean;
    hidden: boolean;
    pinned: boolean;
    width: number;
    height: number;
    opacity: number;
  }>;
}

export type { IPinPanel as default };
