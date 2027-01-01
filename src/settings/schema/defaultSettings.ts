/**
 * 生成各平台的应用默认设置与截图刷新备用键。
 */
import {
  defaultAppearance
} from "@/theme/defaults";
import {
  toolIds
} from "@/shared/contracts/tools";
import type {
  TToolId
} from "@/shared/contracts/tools";

import type ISettings from "./ISettings";
import selectionDefaults from "./selectionDefaults";

/**
 * 每次生成独立副本，解析本地设置时不会改写公共默认值。
 * @param mac 是否按 macOS 规则设置默认值。
 * @returns 一份独立的应用默认设置。
 */
function defaultSettings(mac: boolean): ISettings {
  return {
    appearance: {
      ...defaultAppearance
    },
    autoCheckUpdates: true,
    closeToTray: true,
    shortcut: mac ? "Fn+F1" : "Alt+F1",
    refreshShortcut: defaultSettings.refreshShortcut(),
    selectionKeys: {
      ...selectionDefaults
    },
    favorites: [
      "screenshot",
      "screen-recorder",
      "pets"
    ],
    enabled: Object.fromEntries(toolIds.map(id => {
      return [
        id,
        id !== "scroll"
      ];
    })) as Record<TToolId, boolean>
  };
}

/**
 * 旧版可能已用 F5 唤起全局截图，保留该快捷键，避免刷新被全局注册抢占。
 * @param shortcut 已配置的全局截图快捷键。
 * @returns 避开截图快捷键的默认刷新按键。
 */
defaultSettings.refreshShortcut = (shortcut?: string): string => {
  return shortcut === "F5" ? "F6" : "F5";
};

export default defaultSettings;
