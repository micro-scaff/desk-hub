/**
 * 为本机快照与 Excel 工作表共用同一套完整设置校验规则。
 */
import {
  parseSettings,
  validFavorites
} from "@/settings/schema";
import type {
  ISettings
} from "@/settings/schema";
import {
  toolIds
} from "@/shared/contracts/tools";
import {
  isHex
} from "@/theme/defaults";

/**
 * 按来源平台校验设置，导入时再处理目标平台的快捷键冲突。
 * @param input 当前版本的设置数据。
 * @returns 校验通过且完成规范化的应用偏好。
 */
export default function validateSettings(input: unknown): ISettings {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("设置数据格式无效。");
  }

  const raw = input as Partial<ISettings>;

  // 按来源平台保留 Command 或 Super，合并时再判断目标系统能否使用。
  const mac = parseSettings.validShortcuts(raw, true);

  if (typeof raw.closeToTray !== "boolean" || (!mac && !parseSettings.validShortcuts(raw, false))
    || typeof raw.appearance?.primaryColor !== "string" || !isHex(raw.appearance.primaryColor)
    || ![
      "dark",
      "light",
      "system"
    ].includes(raw.appearance.mode)
    || toolIds.some(id => {
      return typeof raw.enabled?.[id] !== "boolean";
    })) {
    throw new Error("设置数据不完整或无效。");
  }

  if (!validFavorites(raw.favorites)) {
    throw new Error("迁移文件 工具收藏列表无效。");
  }

  if (typeof raw.autoCheckUpdates !== "boolean") {
    throw new TypeError("迁移文件 自动检查更新设置无效。");
  }

  const parsed = parseSettings(raw, mac);

  if (raw.appearance.sidebarMode !== parsed.appearance.sidebarMode) {
    throw new Error("迁移文件 侧边栏显示方式无效。");
  }

  if (raw.annotation !== undefined && !parsed.annotation) {
    throw new Error("迁移文件 标注偏好无效。");
  }

  return parsed;
}
