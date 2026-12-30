/** 约定截图流程所需的窗口和应用服务。 */
import type {
  BrowserWindow,
  Rectangle
} from "electron";

/** 截图模块只依赖窗口工厂和识别回调，不直接引用应用外壳。 */
interface ICaptureHost {

  /**
   * 在取屏前暂停桌宠交互，按本轮设置决定是否隐藏。
   * @param signal 采集结束或取消时触发的信号。
   * @param keepDesktopPets 是否让原本可见的桌面宠物保留在画面中。
   * @returns 是否有可见浮层被隐藏。
   */
  prepareForCapture?(signal: AbortSignal, keepDesktopPets: boolean): boolean;

  /** 获取需要从自动选窗候选中排除的透明桌宠层。 */
  getPetWindow?(): BrowserWindow | undefined;
  onCaptured?(): void;
  createOverlay(bounds: Rectangle): BrowserWindow;
  createPin(bounds: Rectangle): BrowserWindow;
  getMainWindow(): BrowserWindow;
  onExtractText(png: Uint8Array): void;
  canExtract(): boolean;
}

export type { ICaptureHost as default };
