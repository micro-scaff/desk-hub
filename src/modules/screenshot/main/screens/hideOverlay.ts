import type {
  BrowserWindow
} from "electron";

/** 刷新或销毁浮层前先移除可见内容，避免 macOS 将窗口底色一起淡出。 */
export default function hideOverlay(win: BrowserWindow, action: "refresh" | "close"): void {
  try {
    if (process.platform === "darwin" && win.isVisible()) {
      win.setOpacity(0);
      win.hide();
    } else if (action === "refresh") {
      win.hide();
    }
  } catch (error) {

    // 刷新必须先收起浮层。结束截图时即使隐藏失败也要继续销毁窗口。
    if (action === "refresh") {
      throw error;
    }
  }

  if (action !== "close" || win.isDestroyed()) {
    return;
  }

  try {
    win.destroy();
  } catch {

    // 单个窗口异常不能中断其他屏幕的清理或阻塞下一轮截图。
    try {
      if (!win.isDestroyed()) {
        win.close();
      }
    } catch (error) {
      console.warn("关闭截图浮层失败", error);
    }
  }
}
