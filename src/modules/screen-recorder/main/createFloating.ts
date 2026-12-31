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

  win.once("ready-to-show", () => {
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
