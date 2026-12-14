/** 约定截图流程所需的窗口和应用服务。 */
import type {
  BrowserWindow,
  Rectangle
} from "electron";

/** 截图模块只依赖窗口工厂和识别回调，不直接引用应用外壳。 */
interface ICaptureHost {

  /**
   * 在取屏前临时让出桌面。
   * @param signal 采集结束或取消时触发的信号。
   * @returns 是否有可见浮层被隐藏。
   */
  hideForCapture?(signal: AbortSignal): boolean;
  createScrollBar(bounds: Rectangle): BrowserWindow;
  createOverlay(bounds: Rectangle): BrowserWindow;
  createPin(bounds: Rectangle): BrowserWindow;
  getMainWindow(): BrowserWindow;
  onExtractText(png: Uint8Array): void;
  canExtract(): boolean;
}

export type { ICaptureHost as default };
