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
export default function defaultSettings(mac: boolean): ISettings {
  return {
    appearance: {
      ...defaultAppearance
    },
    closeToTray: true,
    shortcut: mac ? "Command+Shift+2" : "Alt+Shift+S",
    favorites: [
      "screenshot",
      "scroll",
      "ocr"
    ],
    enabled: Object.fromEntries(toolIds.map(id => {
      return [
        id,
        true
      ];
    })) as Record<TToolId, boolean>
  };
}
