/** 猫狗共用透明浮层，避免在系统窗口总览里单独占位。 */
import {
  BrowserWindow
} from "electron";
import type {
  Rectangle
} from "electron";

import t from "@/i18";

import type IPetWindowHost from "./IPetWindowHost";

/**
 * 建立隐藏浮层，宠物组件完成首次渲染后再由主进程无焦点显示。
 * @param bounds 主窗口所在显示器的工作区，使用逻辑像素。
 * @param host 应用提供的窗口隔离配置和页面加载方法。
 * @returns 猫咪与小狗共用的桌面窗口。
 */
export default function createPet(bounds: Rectangle, host: IPetWindowHost): BrowserWindow {
  const win = new BrowserWindow({
    ...bounds,
    webPreferences: host.webPreferences,
    title: t("pets:desktopPets"),
    show: false,

    // macOS 的普通无焦点窗口仍可能激活整个应用，拖拽使用非激活面板。
    type: process.platform === "darwin" ? "panel" : undefined,
    transparent: true,
    backgroundColor: "#00000000",
    frame: false,
    focusable: false,
    acceptFirstMouse: true,
    hiddenInMissionControl: true,
    hasShadow: false,
    resizable: false,
    movable: false,
    fullscreenable: false,
    roundedCorners: false,
    skipTaskbar: true,
    alwaysOnTop: true
  });

  if (process.platform === "darwin") {
    win.setVisibleOnAllWorkspaces(true, {
      visibleOnFullScreen: true
    });
    win.setHiddenInMissionControl(true);
  }

  win.setIgnoreMouseEvents(true, {
    forward: true
  });
  host.loadWindow(win, "pets");

  return win;
}
