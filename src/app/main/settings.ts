/** 统一保存应用设置并为通用工具数据提供受限读写。 */
import {
  app,
  BrowserWindow,
  ipcMain
} from "electron";
import type {
  IpcMainInvokeEvent
} from "electron";

import parsePreferences from "@/shared/contracts/capture/parsePreferences";
import captureShortcut from "@/platform/shortcuts/captureShortcut";
import {
  readData,
  writeData
} from "@/platform/storage";
import {
  defaultSettings,
  normalizeShortcut,
  parseSettings,
  validFavorites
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

interface ISettingsService {
  getSettings: () => ISettings;
  saveSettings: (value: ISettings, persist: () => void) => ISettings;
  saveFavorites: (event: IpcMainInvokeEvent, input: unknown) => ISettings;
}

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
 * @returns 读取和提交设置的接口，供常规保存与数据迁移共用。
 */
export function registerSettings(
    capture: () => Promise<void>,
    onChange: (prefs: ISettings) => void,
    onSaved: (key: TToolId, value: unknown) => void
): ISettingsService {
  let prefs = readSettings();

  function tryRegister(key: string): boolean {
    try {
      return captureShortcut.register(key, capture);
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

  // 校验快捷键成功后再执行持久化。迁移可在同一次提交中写入其他存档。
  function saveSettings(next: ISettings, persist: () => void): ISettings {
    let nextShortcut = next.enabled.screenshot ? next.shortcut : undefined;

    // 重试注册原来被占用的快捷键。若用户只改了其他设置，仍允许保存。
    if (nextShortcut && nextShortcut !== activeShortcut && !tryRegister(nextShortcut)) {
      if (!prefs.enabled.screenshot || nextShortcut !== prefs.shortcut) {
        throw new Error("截图快捷键已被占用，请在设置中更换。");
      }

      nextShortcut = undefined;
    }

    try {
      persist();
    } catch (error) {
      if (nextShortcut && nextShortcut !== activeShortcut) {
        captureShortcut.unregister(nextShortcut);
      }

      throw error;
    }

    // 写入成功后才注销旧快捷键，保证保存失败时原来的快捷键仍可使用。
    if (activeShortcut && activeShortcut !== nextShortcut) {
      captureShortcut.unregister(activeShortcut);
    }

    activeShortcut = nextShortcut;
    prefs = next;
    onChange(prefs);

    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send("settings:changed", prefs);
    }

    return prefs;
  }

  // 收藏只影响主窗口，不重新注册快捷键或更新托盘和截图浮层。
  function saveFavorites(event: IpcMainInvokeEvent, input: unknown): ISettings {
    if (!validFavorites(input)) {
      throw new Error("工具收藏列表无效。");
    }

    const next = {
      ...prefs,
      favorites: [
        ...input
      ]
    };

    writeData("settings", next);
    prefs = next;
    event.sender.send("settings:changed", prefs);

    return prefs;
  }

  ipcMain.handle("settings:palette", (_event, input:unknown) => {
    const next = {
      ...prefs,
      annotation: parsePreferences(input)
    };

    writeData("settings", next);
    prefs = next;
  });
  ipcMain.handle("settings:save", (_event, value) => {
    if (!normalizeShortcut(value?.shortcut, mac)) {
      throw new Error("当前系统不支持此截图快捷键。");
    }

    const next = parseSettings(value, mac);

    // 普通设置表单可能仍持有旧快照，保留专用通道刚保存的收藏及调色板。
    next.favorites = prefs.favorites;

    if(prefs.annotation) {
      next.annotation = prefs.annotation;
    }

    return saveSettings(next, () => {
      writeData("settings", next);
    });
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
    return captureShortcut.unregisterAll();
  });
  onChange(prefs);

  return {
    getSettings: () => {
      return prefs;
    },
    saveSettings,
    saveFavorites
  };
}
