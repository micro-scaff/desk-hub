import type IPreferences from "./IPreferences";
import parsePreferences from "./parsePreferences";
import preferencesKey from "./preferencesKey";

export default function readPreferences(): IPreferences {
  try {
    const json = localStorage.getItem(preferencesKey);

    if (json) {
      return parsePreferences(JSON.parse(json));
    }
  } catch {

    // 损坏的配置或不可用的浏览器存储不影响截图。
  }

  return {
    name: "常用颜色",
    colors: [
      "#ee3939ff",
      "#ff932fff",
      "#ffdb36ff",
      "#12b875ff",
      "#2886f2ff",
      "#8050c7ff",
      "#16171eff",
      "#ffffffff"
    ],
    nibs: [
      1,
      2.5,
      5,
      10,
      18
    ],
    brushes: {}
  };
}
