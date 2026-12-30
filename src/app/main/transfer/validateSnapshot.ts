import {
  isAppointment
} from "@/modules/calendar/services";
import {
  validNotes
} from "@/modules/notes/utils";
import {
  parseHome
} from "@/modules/pets/domain";
import {
  parseTasks
} from "@/modules/tasks/utils";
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

import type ISnapshot from "./ISnapshot";

function validateSettings(raw?: ISettings): ISettings {

  // 按来源平台保留 Command 或 Super，合并时再判断目标系统能否使用。
  const mac = parseSettings.validShortcuts(raw, true);

  if (!raw || typeof raw.closeToTray !== "boolean" || (!mac && !parseSettings.validShortcuts(raw, false))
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

  if (raw.favorites !== undefined && !validFavorites(raw.favorites)) {
    throw new Error("迁移文件 工具收藏列表无效。");
  }

  if (raw.autoCheckUpdates !== undefined && typeof raw.autoCheckUpdates !== "boolean") {
    throw new Error("迁移文件 自动检查更新设置无效。");
  }

  const parsed = parseSettings(raw, mac);

  if (raw.appearance.sidebarMode !== undefined && raw.appearance.sidebarMode !== parsed.appearance.sidebarMode) {
    throw new Error("迁移文件 侧边栏显示方式无效。");
  }

  if(raw.annotation !== undefined && !parsed.annotation) {
    throw new Error("迁移文件 标注偏好无效。");
  }

  return parsed;
}

/**
 * 使用各工具的原生校验规则，禁止以缺失或损坏的记录覆盖本机数据。
 * @param input 待验证的完整数据快照。
 * @returns 通过校验的完整快照。
 */
export default function validateSnapshot(input: unknown): ISnapshot {
  const data = input as Partial<ISnapshot> | null;

  if (!data || !Array.isArray(data.tasks) || data.pets === undefined) {
    throw new Error("迁移数据不完整。");
  }

  const {
    calendar, notes
  } = data;

  if (!Array.isArray(calendar) || !calendar.every(isAppointment) || new Set(calendar.map(item => {
    return item.id;
  })).size !== calendar.length) {
    throw new Error("日程内容无效或编号重复。");
  }

  if (!validNotes(notes)) {
    throw new Error("便签内容无效或编号重复。");
  }

  return {
    settings: validateSettings(data.settings),
    tasks: parseTasks(data.tasks),
    calendar,
    notes,

    // 导入导出期间不结算宠物状态，也不为尚未打开过的工具创建档案。
    pets: data.pets === null ? null : parseHome(data.pets, 0)
  };
}
