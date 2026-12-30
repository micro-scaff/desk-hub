import type {
  BrowserWindow
} from "electron";

/**
 * 便签服务依赖的主窗口、窗口工厂与可选的独立编辑通知。
 */
interface INoteHost {
  main: BrowserWindow;

  /**
   * 便签窗口聚焦后首次保存正文变更时通知应用，单独调整颜色或置顶不触发。
   * @returns {void} 无返回值。
   */
  onEdited?: () => void;

  /**
   * 为新建或尚未打开的便签创建独立编辑窗口。
   * @param pinned 是否让新窗口保持置顶。
   * @returns 用于绑定当前便签的桌面窗口。
   */
  create: (pinned: boolean) => BrowserWindow;
}

export type { INoteHost as default };
