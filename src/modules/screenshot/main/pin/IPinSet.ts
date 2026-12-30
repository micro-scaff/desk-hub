import type {
  BrowserWindow
} from "electron";

import type TPinBackground from "../../types/TPinBackground";
import type IPin from "./IPin";

/**
 * 贴图管理器共享的窗口索引、分组顺序、隔离显示状态和默认背景。
 */
interface IPinSet {
  pins: Map<number, IPin>;
  groups: string[];
  solo: boolean;
  background: TPinBackground;

  /**
   * 获取贴图操作关联的应用主窗口。
   * @returns 当前的主窗口实例。
   */
  main: () => BrowserWindow;
}

export type { IPinSet as default };
