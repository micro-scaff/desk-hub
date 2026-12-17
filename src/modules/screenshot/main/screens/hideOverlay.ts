import type {
  BrowserWindow
} from "electron";

/** 刷新或销毁浮层前先移除可见内容，避免 macOS 将窗口底色一起淡出。 */
export default function hideOverlay(win: BrowserWindow, action: "refresh" | "close"): void {
  if (process.platform === "darwin" && win.isVisible()) {
    win.setOpacity(0);
    win.hide();
  } else if (action === "refresh") {
    win.hide();
  }

  if (action === "close") {
    win.destroy();
  }
}
