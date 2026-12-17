import type IPreferences from "./IPreferences";
import parsePreferences from "./parsePreferences";
import preferencesKey from "./preferencesKey";

export default function savePreferences(next: IPreferences): boolean {
  try {
    const value = parsePreferences(next);

    const encoded = JSON.stringify(value);

    if (localStorage.getItem(preferencesKey) === encoded) {
      return true;
    }

    localStorage.setItem(preferencesKey, encoded);
    void window.deskHub.savePalette(value).catch(() => {
      return console.warn("标注偏好仅保存在本机。");
    });
    window.dispatchEvent(new Event(preferencesKey));

    return true;
  } catch {
    return false;
  }
}
