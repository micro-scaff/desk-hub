/** 按本地时间结算宠物状态，应用关闭期间也会自然消耗。 */
import type {
  IPet
} from "../types";
import petRules from "./petRules";

const {
  decay, min
} = petRules.stats;

const interval = decay.intervalMinutes * 60 * 1000;

/**
 * 每过一刻钟扣减一点状态。只推进完整周期以保留余数，时钟回拨时跳过已结算时段。
 * @param pet 上次结算后的宠物数据。
 * @param now 当前时间戳，单位为毫秒。
 * @returns 结算后的宠物数据，无完整周期时复用原记录。
 */
export default function settlePet(pet: IPet, now: number): IPet {
  const ticks = Math.floor((now - pet.updatedAt) / interval);

  if (ticks <= 0) {
    return pet;
  }

  return {
    ...pet,
    fullness: Math.max(min, pet.fullness - ticks * decay.loss.fullness),
    mood: Math.max(min, pet.mood - ticks * decay.loss.mood),
    energy: Math.max(min, pet.energy - ticks * decay.loss.energy),
    updatedAt: pet.updatedAt + ticks * interval
  };
}
