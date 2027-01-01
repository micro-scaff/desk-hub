/**
 * 校验工作表导入的应用设置，保留旧版未提供的字段。
 */
import type {
  ISettings
} from "@/settings/schema";

import type IImportSnapshot from "../IImportSnapshot";
import validateSnapshot from "../validateSnapshot";

/**
 * 校验设置并保留可选字段的缺省语义，避免覆盖本机配置。
 * @param input 从迁移工作表还原的设置。
 * @returns 通过校验且保留原有可选字段的设置。
 */
export default function validateSettings(input: unknown): NonNullable<IImportSnapshot["settings"]> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("设置数据格式无效。");
  }

  const settings = input as Partial<ISettings>;

  const snapshot = validateSnapshot({
    settings,
    calendar: [],
    notes: [],
    tasks: [],
    pets: null
  }).settings as NonNullable<IImportSnapshot["settings"]>;

  // 区分文件缺失的字段和用户显式导出的默认值。
  if (settings.appearance && !Object.hasOwn(settings.appearance, "sidebarMode")) {
    delete snapshot.appearance.sidebarMode;
  }

  if (!Object.hasOwn(settings, "favorites")) {
    delete snapshot.favorites;
  }

  if (!Object.hasOwn(settings, "autoCheckUpdates")) {
    delete snapshot.autoCheckUpdates;
  }

  if (!Object.hasOwn(settings, "refreshShortcut")) {
    delete snapshot.refreshShortcut;
  }

  if (!Object.hasOwn(settings, "selectionKeys")) {
    delete snapshot.selectionKeys;
  }

  return snapshot;
}
