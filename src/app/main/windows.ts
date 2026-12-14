import {
  app,
  BrowserWindow,
  Menu
} from "electron";

import {
  join
} from "node:path";

const mac = process.platform === "darwin";

const webPreferences = {
  preload: join(__dirname, "../preload/index.js"),
  sandbox: true,
  contextIsolation: true,
  nodeIntegration: false
};

export function loadWindow(window: BrowserWindow, overlay = false): void {
  window.webContents.setWindowOpenHandler(() => {
    return {
      action: "deny"
    };
  });
  window.webContents.on("will-navigate", event => {
    return event.preventDefault();
  });
  const devUrl = process.env.ELECTRON_RENDERER_URL;

  if (!app.isPackaged && devUrl) {
    void window.loadURL(devUrl + (overlay ? "?overlay=1" : ""));
  } else {
    void window.loadFile(join(__dirname, "../renderer/index.html"), {
      query: overlay ? {
        overlay: "1"
      } : {}
    });
  }
}

export function createOverlay(bounds: Electron.Rectangle): BrowserWindow {
  const overlay = new BrowserWindow({
    ...bounds,
    webPreferences,
    show: false,
    frame: false,
    skipTaskbar: true,
    resizable: false,
    fullscreenable: false,
    movable: false,
    hasShadow: false,
    roundedCorners: false,
    backgroundColor: "#101012",
    enableLargerThanScreen: true,
    acceptFirstMouse: true
  });

  loadWindow(overlay, true);

  return overlay;
}

export function createMainWindow(shouldHide: () => boolean): BrowserWindow {
  const main = new BrowserWindow({
    title: "DeskHub",
    width: 1152,
    height: 740,
    minWidth: 960,
    minHeight: 660,
    show: false,
    backgroundColor: "#F7F7FA",
    autoHideMenuBar: true,
    titleBarStyle: mac ? "hiddenInset" : "default",
    webPreferences
  });

  let quitting = false;

  app.on("before-quit", () => {
    quitting = true;
  });
  main.on("close", event => {
    if (quitting) {
      return;
    }

    if (shouldHide()) {
      event.preventDefault();
      main.hide();
    } else {
      app.quit();
    }
  });

  if (!mac) {
    Menu.setApplicationMenu(null);
  }

  return main;
}
