import type ISettings from "./ISettings";

/**
 * 仅提交此次编辑过的字段，避免设置页和侧栏同时保存时互相覆盖。
 */
type TSettingsPatch = Partial<Pick<ISettings, "shortcut" | "refreshShortcut" | "closeToTray" | "autoCheckUpdates" | "enabled">> & {
  appearance?: Partial<ISettings["appearance"]>;
};

export type { TSettingsPatch as default };
