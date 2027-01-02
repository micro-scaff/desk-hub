/** 把页面装载和窗口隔离配置留给宿主。 */
import type {
  BrowserWindow,
  WebPreferences
} from "electron";

/**
 * 应用统一提供渲染入口与进程隔离配置，宠物模块自行管理透明窗口。
 */
interface IPetWindowHost {

  /**
   * 向独立的桌面宠物窗口加载渲染页面。
   * @param window 已创建的宠物窗口。
   * @param view 桌面宠物视图标识。
   * @returns {void} 无返回值。
   */
  loadWindow: (window: BrowserWindow, view: "pets") => void;

  /**
   * 向应用同步宠物的临时隐藏状态。
   * @param quiet 是否处于安静时段。
   * @returns {void} 无返回值。
   */
  onQuiet?: (quiet:boolean)=>void;

  /**
   * 从桌面宠物切换到主窗口的庭院页面。
   * @returns {void} 无返回值。
   */
  openGarden?: () => void;
  webPreferences: WebPreferences;
}

export type { IPetWindowHost as default };
