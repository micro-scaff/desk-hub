import type ICsvSnapshot from "../ICsvSnapshot";
import validateSnapshot from "../validateSnapshot";

interface IRawSettings {
  appearance?: object;
  enabled?: object;
}

type TRecords = Omit<ICsvSnapshot, "settings" | "pets"> & { pets: object | null };

export default function validateCsv(settings: IRawSettings, other: TRecords): ICsvSnapshot {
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

  const snapshot: ICsvSnapshot = validateSnapshot({
    settings: legacy ? {
      ...settings,
      enabled: {
        ...enabled,
        ...office
      }
    } : settings,
    ...other
  });

  // 区分旧文件缺失的字段和用户显式导出的默认值。
  if (legacy) {
    delete snapshot.settings.enabled["word-pdf"];
    delete snapshot.settings.enabled["word-images"];
    delete snapshot.settings.enabled["ppt-images"];
  }

  if (settings.appearance && !Object.hasOwn(settings.appearance, "sidebarMode")) {
    delete snapshot.settings.appearance.sidebarMode;
  }

  if (!Object.hasOwn(settings, "favorites")) {
    delete snapshot.settings.favorites;
  }

  if (!Object.hasOwn(settings, "refreshShortcut")) {
    delete snapshot.settings.refreshShortcut;
  }

  return snapshot;
}
