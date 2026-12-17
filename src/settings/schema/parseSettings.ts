import parsePreferences from "@/shared/contracts/capture/parsePreferences";
import {
  isHex
} from "@/theme/defaults";
import {
  toolIds
} from "@/shared/contracts/tools";

import defaultSettings from "./defaultSettings";
import type ISettings from "./ISettings";
import normalizeShortcut from "./normalizeShortcut";
import validFavorites from "./validFavorites";

/** 仅使用通过校验的字段覆盖默认值。旧存档缺少新工具开关时沿用默认设置。 */
export default function parseSettings(input: unknown, mac: boolean): ISettings {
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

  if(saved.annotation !== undefined) {
    try{
      prefs.annotation = parsePreferences(saved.annotation);
    }catch{

      // 损坏的调色板不影响其他设置。
      delete prefs.annotation;
    }
  }

  if (typeof saved.closeToTray === "boolean") {
    prefs.closeToTray = saved.closeToTray;
  }

  prefs.shortcut = normalizeShortcut(saved.shortcut, mac) ?? prefs.shortcut;

  if (validFavorites(saved.favorites)) {
    prefs.favorites = [
      ...saved.favorites
    ];
  }

  for (const id of toolIds) {
    const enabled = saved.enabled?.[id];

    if (typeof enabled === "boolean") {
      prefs.enabled[id] = enabled;
    }
  }

  return prefs;
}
