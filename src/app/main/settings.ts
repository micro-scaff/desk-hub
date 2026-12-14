/** 统一保存应用设置并为通用工具数据提供受限读写。 */
import {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain
} from "electron";

import {
  readData,
  writeData
} from "@/platform/storage";
import {
  defaultSettings,
  parseSettings
} from "@/settings/schema";
import type {
  ISettings
} from "@/settings/schema";
import {
  toolIds
} from "@/shared/contracts/tools";
import type {
  TToolId
} from "@/shared/contracts/tools";

const mac = process.platform === "darwin";

function readSettings(): ISettings {
  try {
    return parseSettings(readData("settings"), mac);
  } catch (error) {
    console.error(error);

    return defaultSettings(mac);
  }
}

/**
 * 注册设置读写与全局快捷键，专用数据通道在各模块中校验。
 * @param capture 快捷键触发的截图操作。
 * @param onChange 设置读取或成功保存后的通知。
 * @param onSaved 工具数据保存后的通知。
 * @returns 获取当前设置的函数。
 */
export function registerSettings(
    capture: () => Promise<void>,
    onChange: (prefs: ISettings) => void,
    onSaved: (key: TToolId, value: unknown) => void
): () => ISettings {
  let prefs = readSettings();

  function tryRegister(key: string): boolean {
    try {
      return globalShortcut.register(key, capture);
    } catch (error) {
      console.warn(error);

      return false;
    }
  }

  let activeShortcut = prefs.enabled.screenshot && tryRegister(prefs.shortcut) ? prefs.shortcut : undefined;

  ipcMain.handle("settings:read", () => {
    return prefs;
  });
  ipcMain.handle("shortcut:available", () => {
    return Boolean(activeShortcut) || !prefs.enabled.screenshot;
  });
  ipcMain.handle("settings:save", (_event, value) => {
    const next = parseSettings(value, mac);

    let nextShortcut = next.enabled.screenshot ? next.shortcut : undefined;

    // 重试注册原来被占用的快捷键。若用户只改了其他设置，仍允许保存。
    if (nextShortcut && nextShortcut !== activeShortcut && !tryRegister(nextShortcut)) {
      if (!prefs.enabled.screenshot || nextShortcut !== prefs.shortcut) {
        throw new Error("截图快捷键已被占用，请在设置中更换。");
      }

      nextShortcut = undefined;
    }

    try {
      writeData("settings", next);
    } catch (error) {
      if (nextShortcut && nextShortcut !== activeShortcut) {
        globalShortcut.unregister(nextShortcut);
      }

      throw error;
    }

    // 写入成功后才注销旧快捷键，保证保存失败时原来的快捷键仍可使用。
    if (activeShortcut && activeShortcut !== nextShortcut) {
      globalShortcut.unregister(activeShortcut);
    }

    activeShortcut = nextShortcut;
    prefs = next;
    onChange(prefs);

    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send("settings:changed", prefs);
    }

    return prefs;
  });
  ipcMain.handle("data:read", (_event, key: TToolId) => {
    if (!toolIds.includes(key) || key === "pets") {
      throw new Error("未知工具");
    }

    return readData(key);
  });
  ipcMain.handle("data:write", (_event, key: TToolId, value) => {
    if (!toolIds.includes(key) || key === "pets") {
      throw new Error("未知工具");
    }

    writeData(key, value);
    onSaved(key, value);
  });

  app.on("will-quit", () => {
    return globalShortcut.unregisterAll();
  });
  onChange(prefs);

  return () => {
    return prefs;
  };
}
