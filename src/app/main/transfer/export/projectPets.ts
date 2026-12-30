import type {
  IPetHome
} from "@/modules/pets/types";
import kinds from "@/modules/pets/species/kinds";

import pickFields from "./pickFields";
import projectAvatar from "./projectAvatar";

/**
 * 导出宠物可配置偏好及完整养成进度，省略未知内部字段。
 * @param home 已保存的宠物档案，未领养时为空。
 * @returns 可迁移的宠物档案。
 */
export default function projectPets(home: IPetHome | null): IPetHome | null {
  if (home === null) {
    return null;
  }

  const result = pickFields(home, [
    "usage",
    "reminders",
    ...kinds
  ]);

  result.usage = pickFields(result.usage, [
    "days",
    "pending"
  ]);

  if (result.usage?.pending) {
    result.usage.pending = pickFields(result.usage.pending, [
      "date",
      "count"
    ]);
  }

  if (result.reminders) {
    result.reminders = pickFields(result.reminders, [
      "tasks",
      "calendar",
      "showTitle",
      "rest",
      "care"
    ]);
  }

  for (const key of kinds) {
    const source = result[key];

    if (!source) {
      continue;
    }

    const pet = pickFields(source, [
      "name",
      "xp",
      "fullness",
      "mood",
      "energy",
      "createdAt",
      "updatedAt",
      "legacyAdult",
      "roaming",
      "roamingMode",
      "rightClickMove",
      "interaction",
      "desktopScale"
    ]);

    const avatar = projectAvatar(source.avatar);

    if (avatar) {
      pet.avatar = avatar;
    }

    result[key] = pet;
  }

  return result;
}
