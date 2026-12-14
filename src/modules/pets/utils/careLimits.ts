/** 养成页与主进程使用同一套互动条件，避免按钮状态与实际可执行动作不一致。 */
import type {
  IPet,
  TPetAction
} from "../types";
import petRules from "./petRules";

/**
 * 判断当前状态能否执行指定互动。
 * @param pet 结算到当前时间的宠物数据。
 * @param action 用户准备执行的操作。
 * @returns 暂时无法执行时的提示，空字符串表示允许。
 */
export default function careLimits(pet: IPet, action: TPetAction): string {
  if (action === "feed" && pet.fullness >= 100) {
    return "已经吃饱啦";
  }

  if (action === "rest" && pet.energy >= 100) {
    return "精力充沛，来玩吧";
  }

  if (action === "play") {
    if (pet.fullness < petRules.playFullness) {
      return "肚子饿了，先吃点东西吧";
    }

    if (pet.energy < petRules.playEnergy) {
      return "有点累了，先休息一下吧";
    }
  }

  return "";
}
