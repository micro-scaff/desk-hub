import presets from "./presets";

/**
 * 首次启动或重置时使用的主题模式、侧栏样式与主色。
 */
const defaultAppearance = {
  mode: "system" as "system" | "light" | "dark",
  sidebarMode: "icons" as "icons" | "labels",
  primaryColor: presets[0].color
};

export default defaultAppearance;
