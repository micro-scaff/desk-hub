import type ISettings from "./ISettings";
import type TSettingsPatch from "./TSettingsPatch";
import parseSettings from "./parseSettings";

/** 普通设置以最新快照为准，收藏和调色板只能由各自的专用通道修改。 */
export default function patchSettings(prefs: ISettings, patch: TSettingsPatch, mac: boolean): ISettings {
  const value = {
    ...prefs,
    ...patch,
    appearance: {
      ...prefs.appearance,
      ...patch.appearance
    },
    favorites: prefs.favorites,
    annotation: prefs.annotation
  };

  if (!parseSettings.validShortcuts(value, mac)) {
    throw new Error("截图或刷新快捷键不受支持，或两个快捷键相同。");
  }

  return parseSettings(value, mac);
}
