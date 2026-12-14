/** 创建独立的透明宠物层，桌面输入始终交给下方窗口。 */
import {
  BrowserWindow
} from "electron";
import type {
  Rectangle
} from "electron";

import loadWindow from "./loadWindow";
import webPreferences from "./webPreferences";

/**
 * 建立隐藏浮层，宠物组件完成首次渲染后再由主进程无焦点显示。
 * @param bounds 主窗口所在显示器的工作区，使用逻辑像素。
 * @returns 猫咪与小狗共用的桌面窗口。
 */
export default function createPet(bounds: Rectangle): BrowserWindow {
  const win = new BrowserWindow({
    ...bounds,
    webPreferences,
    title: "桌面宠物",
    show: false,
    transparent: true,
    backgroundColor: "#00000000",
    frame: false,
    focusable: false,
    hasShadow: false,
    resizable: false,
    movable: false,
    fullscreenable: false,
    roundedCorners: false,
    skipTaskbar: true,
    alwaysOnTop: true
  });

  win.setIgnoreMouseEvents(true);
  loadWindow(win, "pets");

  return win;
}
