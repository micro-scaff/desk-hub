/**
 * 合并已领养档案、成长进度及宠物的互动记忆。
 */
import type {
  IPet,
  IPetHome
} from "../types";
import mergeMemory from "../interaction/memory/mergeMemory";
import adoptedPets from "./adoptedPets";
import desktopRoster from "./desktopRoster";
import localDate from "./localDate";
import parseUsage from "./parseUsage";

/**
 * 外观和设置跟随导入，保留同槽位已获得的成长值和旧版成年资格。
 * @param local 本地宠物。
 * @param incoming 导入的宠物。
 * @returns 合并后的宠物。
 */
function mergePet(local: IPet, incoming: IPet): IPet {
  const pet = {
    ...incoming,
    xp: Math.max(local.xp, incoming.xp)
  };

  if (local.legacyAdult) {
    pet.legacyAdult = true;
  }

  if (local.memory) {
    pet.memory = mergeMemory(local.memory, incoming.memory);
  }

  return pet;
}

/**
 * 导入时按自然日合并，今日未满的次数取较大值，避免反复导入叠加。
 * @param local 已校验的本地档案。
 * @param incoming 已校验的导入档案。
 * @param now 导入时的时间戳。
 * @returns 兼容无宠物数据情况的合并结果。
 */
export default function mergeHome(local: IPetHome | null, incoming: IPetHome | null, now: number): IPetHome | null {
  if (!local || !incoming) {
    const home = incoming ?? local;

    return home ? desktopRoster(home).home : null;
  }

  const date = localDate(now);

  const count = Math.max(
      local.usage.pending?.date === date ? local.usage.pending.count : 0,
      incoming.usage.pending?.date === date ? incoming.usage.pending.count : 0
  );

  const merged = {
    ...incoming,
    usage: parseUsage({
      days: [
        ...local.usage.days,
        ...incoming.usage.days
      ],
      pending: count > 0 ? {
        date,
        count
      } : undefined
    })
  };

  if (!incoming.frequency && local.frequency) {
    merged.frequency = local.frequency;
  }

  // 从旧版备份恢复猫狗时，保留本地后来领养的物种及其进度。
  for (const [
    kind,
    pet
  ] of adoptedPets(local)) {
    const other = incoming[kind];

    merged[kind] = other ? mergePet(pet, other) : pet;
  }

  // 两份档案分别未满员时，合并后的漫游宠物也可能超出上限。
  return desktopRoster(merged).home;
}
