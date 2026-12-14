import {
  BrowserWindow
} from "electron";
import type {
  Rectangle
} from "electron";

import loadWindow from "./loadWindow";
import webPreferences from "./webPreferences";

export default function createScrollBar(bounds: Rectangle): BrowserWindow {
  const win = new BrowserWindow({
    ...bounds,
    webPreferences,
    frame: false,
    resizable: false,
    movable: false,
    hasShadow: false,
    show: false,
    skipTaskbar: true,
    fullscreenable: false,
    acceptFirstMouse: true
  });

  win.setAlwaysOnTop(true, "screen-saver");

  if (process.platform === "darwin") {
    win.setVisibleOnAllWorkspaces(true, {
      visibleOnFullScreen: true
    });
  }

  win.once("ready-to-show", () => {
    win.showInactive();
  });
  loadWindow(win, "scrollBar");

  return win;
}
