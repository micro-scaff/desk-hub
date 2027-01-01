/**
 * 合并并校验应用偏好变更。
 */
import type ISettings from "./ISettings";
import type TSettingsPatch from "./TSettingsPatch";
import parseSettings from "./parseSettings";

/**
 * 普通设置以最新快照为准，收藏和调色板只能由各自的专用通道修改。
 * @param prefs 当前完整设置。
 * @param patch 本次提交的设置变更。
 * @param mac 是否按 macOS 规则校验快捷键。
 * @returns 应用有效变更后的设置快照。
 */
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

  if (!value.selectionKeys || !value.refreshShortcut || !parseSettings.validShortcuts(value, mac)) {
    throw new Error("截图快捷键不受支持或存在重复。");
  }

  return parseSettings(value, mac);
}
