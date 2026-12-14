import type {
  BrowserWindow,
  Rectangle
} from "electron";

/** 截图模块只依赖窗口工厂和识别回调，不直接引用应用外壳。 */
interface ICaptureHost {
  createScrollBar(bounds: Rectangle): BrowserWindow;
  createOverlay(bounds: Rectangle): BrowserWindow;
  createPin(bounds: Rectangle): BrowserWindow;
  getMainWindow(): BrowserWindow;
  onExtractText(png: Uint8Array): void;
  canExtract(): boolean;
}

export type { ICaptureHost as default };
