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

/** 每次生成独立副本，解析本地设置时不会改写公共默认值。 */
function defaultSettings(mac: boolean): ISettings {
  return {
    appearance: {
      ...defaultAppearance
    },
    autoCheckUpdates: true,
    closeToTray: true,
    shortcut: mac ? "Fn+1" : "Alt+1",
    refreshShortcut: defaultSettings.refreshShortcut(),
    favorites: [
      "screenshot",
      "scroll",
      "ocr"
    ],
    enabled: Object.fromEntries(toolIds.map(id => {
      return [
        id,
        id !== "scroll"
      ];
    })) as Record<TToolId, boolean>
  };
}

/** 旧版可能已用 F5 唤起全局截图，保留该快捷键，避免刷新被全局注册抢占。 */
defaultSettings.refreshShortcut = (shortcut?: string): string => {
  return shortcut === "F5" ? "F6" : "F5";
};

export default defaultSettings;
