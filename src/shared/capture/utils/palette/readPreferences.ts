import type IPreferences from "./IPreferences";
import parsePreferences from "./parsePreferences";
import preferencesKey from "./preferencesKey";

/**
 * 读取并校验本地保存的调色板和画笔设置。
 * @returns 可用的标注偏好，存储为空、损坏或不可访问时使用内置默认值。
 */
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
