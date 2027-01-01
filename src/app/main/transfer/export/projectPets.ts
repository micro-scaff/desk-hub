/**
 * 提取可随备份迁移的桌宠偏好、养成状态与收藏。
 */
import type {
  IPetHome
} from "@/modules/pets/types";
import kinds from "@/modules/pets/species/kinds";
import {
  games,
  gifts
} from "@/modules/pets/interaction/memory";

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
    "frequency",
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

    if (source.memory) {
      const memory = pickFields(source.memory, [
        "touches",
        "last"
      ]);

      if (source.memory.nest) {
        memory.nest = pickFields(source.memory.nest, [
          "x",
          "y",
          "count"
        ]);
      }

      if (source.memory.games) {
        memory.games = pickFields(source.memory.games, games);
      }

      if (source.memory.friends) {
        memory.friends = pickFields(source.memory.friends, kinds);
      }

      if (source.memory.gifts) {
        memory.gifts = pickFields(source.memory.gifts, gifts[key]);
      }

      pet.memory = memory;
    }

    if (avatar) {
      pet.avatar = avatar;
    }

    result[key] = pet;
  }

  return result;
}
