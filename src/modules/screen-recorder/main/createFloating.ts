/**
 * 管理录制临时窗口的显示与加载失败后的回收。
 */
import {
  BrowserWindow
} from "electron";
import type {
  Rectangle,
  WebPreferences
} from "electron";

/**
 * 创建不占用任务栏的录制控制条或绘图窗口。
 * @param box 桌面逻辑坐标。
 * @param overlay 是否为交互绘图窗口。
 * @param webPreferences 应用统一安全配置。
 * @returns 等待装载的窗口。
 */
export default function create(box:Rectangle, overlay:boolean, webPreferences:WebPreferences):BrowserWindow {
  const win = new BrowserWindow({
    ...box,
    transparent: true,
    frame: false,
    show: false,
    hasShadow: false,
    resizable: false,
    movable: !overlay,
    skipTaskbar: true,
    fullscreenable: false,
    webPreferences
  });

  win.setContentProtection(true);
  win.setAlwaysOnTop(true, overlay ? "screen-saver" : "pop-up-menu");

  if(process.platform === "darwin") {
    win.setVisibleOnAllWorkspaces(true, {
      visibleOnFullScreen: true
    });
  }

  /**
   * 加载失败时通过窗口关闭事件唤醒等待框选的主窗口。
   * @returns {void} 无返回值。
   */
  function failed(): void {
    if (!win.isDestroyed()) {
      win.destroy();
    }
  }

  const timer = setTimeout(failed, 15_000);

  win.once("closed", () => {
    clearTimeout(timer);
  });
  win.webContents.on("did-fail-load", (_event, _code, _reason, _url, mainFrame) => {
    if (mainFrame) {
      failed();
    }
  });
  win.webContents.once("render-process-gone", failed);
  win.once("ready-to-show", () => {
    clearTimeout(timer);

    if(!win.isDestroyed()) {
      if(overlay) {
        win.show();
      }else{
        win.showInactive();
      }
    }
  });

  return win;
}
