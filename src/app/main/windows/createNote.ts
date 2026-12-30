import {
  BrowserWindow
} from "electron";

import loadWindow from "./loadWindow";
import webPreferences from "./webPreferences";

/**
 * 独立无边框便签保留拖动与缩放能力，关闭主界面后仍可在桌面编辑。
 * @param pinned 便签是否置顶。
 * @returns 新建的独立便签窗口。
 */
export default function createNote(pinned: boolean): BrowserWindow {
  const win = new BrowserWindow({
    width: 320,
    height: 296,
    minWidth: 240,
    minHeight: 168,
    frame: false,
    show: false,
    alwaysOnTop: pinned,
    backgroundColor: "#fff1b8",
    fullscreenable: false,
    webPreferences
  });

  win.once("ready-to-show", () => {
    win.show();
  });
  loadWindow(win, "note");

  return win;
}
