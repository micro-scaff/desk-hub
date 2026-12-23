import type {
  IPet,
  IPetHome
} from "../types";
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
    return incoming ?? local;
  }

  const date = localDate(now);

  const count = Math.max(
      local.usage.pending?.date === date ? local.usage.pending.count : 0,
      incoming.usage.pending?.date === date ? incoming.usage.pending.count : 0
  );

  return {
    ...incoming,
    cat: mergePet(local.cat, incoming.cat),
    dog: mergePet(local.dog, incoming.dog),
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
}
