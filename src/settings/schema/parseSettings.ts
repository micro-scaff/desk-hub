/**
 * 读取应用偏好，区分旧存档兼容与主动保存校验。
 */
import parsePreferences from "@/shared/contracts/capture/parsePreferences";
import {
  isHex
} from "@/theme/defaults";
import {
  toolIds
} from "@/shared/contracts/tools";

import defaultSettings from "./defaultSettings";
import type ISettings from "./ISettings";
import normalizeOverlayShortcut from "./normalizeOverlayShortcut";
import resolveSelectionKeys from "./resolveSelectionKeys";
import normalizeShortcut from "./normalizeShortcut";
import validFavorites from "./validFavorites";

/**
 * 仅使用通过校验的字段覆盖默认值。旧存档缺少新工具开关时沿用默认设置。
 * @param input 本地存档或迁移文件中的设置。
 * @param mac 是否按 macOS 快捷键规则解析。
 * @returns 当前版本的完整设置。
 */
function parseSettings(input: unknown, mac: boolean): ISettings {
  const prefs = defaultSettings(mac);

  if (!input || typeof input !== "object") {
    return prefs;
  }

  const saved = input as Partial<ISettings>;

  if (typeof saved.appearance?.primaryColor === "string" && isHex(saved.appearance.primaryColor)) {
    prefs.appearance.primaryColor = saved.appearance.primaryColor.toUpperCase();
  }

  if (saved.appearance && [
    "dark",
    "light",
    "system"
  ].includes(saved.appearance.mode)) {
    prefs.appearance.mode = saved.appearance.mode;
  }

  if (saved.appearance?.sidebarMode === "icons" || saved.appearance?.sidebarMode === "labels") {
    prefs.appearance.sidebarMode = saved.appearance.sidebarMode;
  }

  if(saved.annotation !== undefined) {
    try{
      prefs.annotation = parsePreferences(saved.annotation);
    }catch{

      // 损坏的调色板不影响其他设置。
      delete prefs.annotation;
    }
  }

  if (typeof saved.autoCheckUpdates === "boolean") {
    prefs.autoCheckUpdates = saved.autoCheckUpdates;
  }

  if (typeof saved.closeToTray === "boolean") {
    prefs.closeToTray = saved.closeToTray;
  }

  prefs.shortcut = normalizeShortcut(saved.shortcut, mac) ?? prefs.shortcut;
  const refresh = normalizeOverlayShortcut(saved.refreshShortcut, mac);

  prefs.refreshShortcut = refresh && refresh !== prefs.shortcut ? refresh : defaultSettings.refreshShortcut(prefs.shortcut);
  prefs.selectionKeys = resolveSelectionKeys(saved.selectionKeys, mac, [
    prefs.shortcut,
    prefs.refreshShortcut
  ]).keys;

  // 只读取当前工具。个别入口下线不影响其他收藏的位置。
  if (Array.isArray(saved.favorites)) {
    const favorites = saved.favorites.filter(id => {
      return toolIds.includes(id);
    });

    if ((favorites.length > 0 || saved.favorites.length === 0) && validFavorites(favorites)) {
      prefs.favorites = favorites;
    }
  }

  for (const id of toolIds) {
    const enabled = saved.enabled?.[id];

    if (typeof enabled === "boolean") {
      prefs.enabled[id] = enabled;
    }
  }

  return prefs;
}

/**
 * 存档读取可回退默认值，用户主动保存或导入时须明确拒绝无效或冲突的按键。
 * @param input 待校验的设置数据。
 * @param mac 是否使用 macOS 的快捷键规则。
 * @returns 截图快捷键是否有效且互不冲突。
 */
parseSettings.validShortcuts = (input: Partial<ISettings> | undefined, mac: boolean): boolean => {
  const capture = normalizeShortcut(input?.shortcut, mac);

  if (!capture) {
    return false;
  }

  const refresh = input?.refreshShortcut === undefined ? defaultSettings.refreshShortcut(capture) : normalizeOverlayShortcut(input.refreshShortcut, mac);

  return Boolean(refresh && refresh !== capture && resolveSelectionKeys(input?.selectionKeys, mac, [
    capture,
    refresh
  ]).valid);
};

export default parseSettings;
