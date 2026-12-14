import {
  app,
  BrowserWindow,
  dialog,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  Tray
} from "electron";

import {
  join
} from "node:path";

import {
  registerCapture
} from "@/modules/screenshot/main";
import {
  registerImageIo
} from "@/platform/images";
import {
  readData,
  writeData
} from "@/platform/storage";
import {
  defaultSettings,
  parseSettings
} from "@/settings/schema";
import {
  toolIds,
  toolNames
} from "@/shared/contracts/tools";
import type {
  TToolId,
  TPage
} from "@/shared/contracts/tools";

import {
  registerVision
} from "./vision";

const mac = process.platform === "darwin";

function loadWindow(window: BrowserWindow, overlay = false): void {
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

const webPreferences = {
  preload: join(__dirname, "../preload/index.js"),
  sandbox: true,
  contextIsolation: true,
  nodeIntegration: false
};

function createOverlay(bounds: Electron.Rectangle): BrowserWindow {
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

function initializeApp(): void {
  let prefs = defaultSettings(mac);

  let main: BrowserWindow;

  let tray: Tray;

  let quitting = false;

  let startCapture: () => Promise<void>;

  let activeShortcut: string | undefined;

  function showMain(page?: TPage): void {
    if (!main || main.isDestroyed()) {
      return;
    }

    if (main.isMinimized()) {
      main.restore();
    }

    main.show();
    main.focus();

    if (page) {
      main.webContents.send("navigate", page);
    }
  }

  async function capture(): Promise<void> {
    if (!prefs.enabled.screenshot) {
      return;
    }

    try {
      await startCapture();
    } catch (error) {
      await dialog.showMessageBox({
        type: "warning",
        title: "截图失败",
        message: error instanceof Error ? error.message : "请检查屏幕录制权限后重试。"
      });
    }
  }

  function updateTray(): void {
    const menu = Menu.buildFromTemplate([
      {
        label: "打开 DeskHub",
        click: () => {
          return showMain();
        }
      },
      {
        type: "separator"
      },
      ...toolIds.filter(id => {
        return prefs.enabled[id];
      }).map(id => {
        return {
          label: id === "screenshot" ? "开始截图" : toolNames[id],
          click: () => {
            return (id === "screenshot" ? void capture() : showMain(id));
          }
        };
      }),
      {
        type: "separator"
      },
      {
        label: "设置",
        click: () => {
          return showMain("settings");
        }
      },
      {
        label: "退出 DeskHub",
        click: () => {
          return app.quit();
        }
      }
    ]);

    tray.setContextMenu(menu);
  }

  function installShortcut(next: typeof prefs): void {
    const key = next.enabled.screenshot ? next.shortcut : undefined;

    if (activeShortcut === key) {
      return;
    }

    if (key && !globalShortcut.register(key, capture)) {
      throw new Error("截图快捷键已被占用，请在设置中更换。");
    }

    if (activeShortcut) {
      globalShortcut.unregister(activeShortcut);
    }

    activeShortcut = key;
  }

  function registerSettings(): void {
    ipcMain.handle("settings:read", () => {
      return prefs;
    });
    ipcMain.handle("shortcut:available", () => {
      return Boolean(activeShortcut) || !prefs.enabled.screenshot;
    });
    ipcMain.handle("settings:save", (_event, value) => {
      const next = parseSettings(value, mac);

      const shortcutChanged = next.shortcut !== prefs.shortcut ||
        next.enabled.screenshot !== prefs.enabled.screenshot;

      if (shortcutChanged) {
        installShortcut(next);
      }

      try {
        writeData("settings", next);
      } catch (error) {
        if (shortcutChanged) {
          installShortcut(prefs);
        }

        throw error;
      }

      prefs = next;
      updateTray();

      for (const window of BrowserWindow.getAllWindows()) {
        window.webContents.send("settings:changed", prefs);
      }

      return prefs;
    });
    ipcMain.handle("data:read", (_event, key: TToolId) => {
      if (!toolIds.includes(key)) {
        throw new Error("未知工具");
      }

      return readData(key);
    });
    ipcMain.handle("data:write", (_event, key: TToolId, value) => {
      if (!toolIds.includes(key)) {
        throw new Error("未知工具");
      }

      writeData(key, value);
    });
  }

  function start(): void {
    try {
      prefs = parseSettings(readData("settings"), mac);
    } catch (error) {
      console.error(error);
    }

    main = new BrowserWindow({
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
    main.on("close", event => {
      if (quitting) {
        return;
      }

      if (prefs.closeToTray) {
        event.preventDefault();
        main.hide();
      } else {
        app.quit();
      }
    });
    main.once("ready-to-show", () => {
      return showMain();
    });

    if (!mac) {
      Menu.setApplicationMenu(null);
    }

    const root = app.isPackaged ? process.resourcesPath : join(app.getAppPath(), "resources");

    const icon = nativeImage.createFromPath(join(root, "tray.png")).resize({
      width: mac ? 18 : 24
    });

    if (mac) {
      icon.setTemplateImage(true);
    }

    tray = new Tray(icon);
    tray.setToolTip("DeskHub");

    if (!mac) {
      tray.on("click", () => {
        return showMain();
      });
    }

    updateTray();
    registerImageIo();
    registerSettings();
    registerVision(id => {
      return prefs.enabled[id];
    });
    startCapture = registerCapture({
      createOverlay,
      getMainWindow: () => {
        return main;
      },
      canExtract: () => {
        return prefs.enabled.ocr;
      },
      onExtractText: png => {
        showMain();
        main.webContents.send("extract", png);
      }
    });

    try {
      installShortcut(prefs);
    } catch (error) {
      console.warn(error);
    }

    loadWindow(main);
  }

  app.on("second-instance", () => {
    return showMain();
  });
  app.on("activate", () => {
    return showMain();
  });
  app.on("before-quit", () => {
    quitting = true;
  });
  app.on("will-quit", () => {
    return globalShortcut.unregisterAll();
  });
  void app.whenReady().then(start);
}

if (app.requestSingleInstanceLock()) {
  initializeApp();
} else {
  app.quit();
}
