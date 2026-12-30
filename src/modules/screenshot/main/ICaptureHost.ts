import type {
  BrowserWindow,
  Rectangle
} from "electron";

/**
 * 由应用层向截图服务提供窗口工厂、桌宠控制与识别回调。
 */
interface ICaptureHost {

  /**
   * 在取屏前暂停桌宠交互，按本轮设置决定是否隐藏。
   * @param signal 采集结束或取消时触发的信号。
   * @param keepDesktopPets 是否让原本可见的桌面宠物保留在画面中。
   * @returns 是否有可见浮层被隐藏。
   */
  prepareForCapture?(signal: AbortSignal, keepDesktopPets: boolean): boolean;

  /**
   * 为自动选窗定位覆盖工作区的透明桌宠层。
   * @returns 需要跳过的桌宠窗口，未创建时为 undefined。
   */
  getPetWindow?(): BrowserWindow | undefined;

  /**
   * 告知应用本轮截图已交付成图或贴图。
   * @returns {void} 无返回值。
   */
  onCaptured?(): void;

  /**
   * 为指定屏幕创建待命的截图浮层。
   * @param bounds 屏幕在桌面上的逻辑边界。
   * @returns 初始隐藏的浮层窗口。
   */
  createOverlay(bounds: Rectangle): BrowserWindow;

  /**
   * 创建独立承载图片或卡片的贴图窗口。
   * @param bounds 初始窗口的桌面逻辑边界。
   * @returns 等待内容加载的贴图窗口。
   */
  createPin(bounds: Rectangle): BrowserWindow;

  /**
   * 获取承载截图工作区的应用窗口。
   * @returns 用于取屏协调和权限校验的主窗口。
   */
  getMainWindow(): BrowserWindow;

  /**
   * 请求应用打开文字识别页并传入截图。
   * @param png 已完成标注和裁切的图片数据。
   * @returns {void} 无返回值。
   */
  onExtractText(png: Uint8Array): void;

  /**
   * 查询应用是否开放从截图转入文字识别的入口。
   * @returns 当前可以识别文字时返回 true。
   */
  canExtract(): boolean;
}

export type { ICaptureHost as default };
