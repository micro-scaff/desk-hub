import type {
  ISettings
} from "@/settings/schema";

import type IImportSnapshot from "../IImportSnapshot";
import validateSnapshot from "../validateSnapshot";

interface IRawSettings {
  appearance?: object;
  enabled?: object;
}

/** 校验设置并保留可选字段的缺省语义，避免覆盖本机配置。 */
export default function validateSettings(input: unknown): NonNullable<IImportSnapshot["settings"]> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("设置数据格式无效。");
  }

  const settings = input as IRawSettings;

  const {
    enabled
  } = settings;

  // 三个入口同时上线。仅在全都缺失时兼容旧备份，部分缺失仍按损坏处理。
  const office = {
    "word-pdf": true,
    "word-images": true,
    "ppt-images": true
  };

  const legacy = enabled && Object.keys(office).every(key => {
    return !Object.hasOwn(enabled, key);
  });

  const snapshot = validateSnapshot({
    settings: legacy ? {
      ...settings,
      enabled: {
        ...enabled,
        ...office
      }
    } : settings as ISettings,
    calendar: [],
    notes: [],
    tasks: [],
    pets: null
  }).settings as NonNullable<IImportSnapshot["settings"]>;

  // 区分文件缺失的字段和用户显式导出的默认值。
  if (legacy) {
    delete snapshot.enabled["word-pdf"];
    delete snapshot.enabled["word-images"];
    delete snapshot.enabled["ppt-images"];
  }

  if (settings.appearance && !Object.hasOwn(settings.appearance, "sidebarMode")) {
    delete snapshot.appearance.sidebarMode;
  }

  if (!Object.hasOwn(settings, "favorites")) {
    delete snapshot.favorites;
  }

  if (!Object.hasOwn(settings, "refreshShortcut")) {
    delete snapshot.refreshShortcut;
  }

  return snapshot;
}
