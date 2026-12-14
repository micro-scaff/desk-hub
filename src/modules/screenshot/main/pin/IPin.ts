import type {
  BrowserWindow,
  Size
} from "electron";

import type {
  IPinView
} from "../../types";

/** 原图随窗口一起保留，允许该贴图刷新后恢复。关闭时释放对应记录。 */
interface IPin extends IPinView {
  win: BrowserWindow;
  size: Size;
  originalScale: number;
  png: Uint8Array;
}

export type { IPin as default };
