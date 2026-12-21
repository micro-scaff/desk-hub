import presets from "./presets";

const defaultAppearance = {
  mode: "system" as "system" | "light" | "dark",
  sidebarMode: "icons" as "icons" | "labels",
  primaryColor: presets[0].color
};

export default defaultAppearance;
