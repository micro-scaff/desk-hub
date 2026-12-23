import type {
  BrowserWindow
} from "electron";

/**
 * 便签服务依赖的主窗口、窗口工厂与可选的独立编辑通知。
 */
interface INoteHost {
  main: BrowserWindow;
  onEdited?: () => void;
  create: (pinned: boolean) => BrowserWindow;
}

export type { INoteHost as default };
