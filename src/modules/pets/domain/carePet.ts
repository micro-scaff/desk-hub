/** 将单次照顾、改名或显示操作转换成可保存的新宠物记录。 */
import {
  clamp
} from "@/shared/utils/geometry";

import type {
  IPet,
  TPetAction
} from "../types";
import careLimits from "./careLimits";
import petRules from "./petRules";
import settlePet from "./settlePet";
import validName from "./validName";

/**
 * 先结算离线消耗，再应用一项操作，失败时保留原档案。
 * @param pet 原有宠物记录。
 * @param action 操作类型，只有喂食、玩耍与休息会增加经验。
 * @param now 当前时间戳，单位为毫秒。
 * @param name 改名时提供的新名字，允许首尾带空白。
 * @returns 操作成功后的宠物记录。
 */
export default function carePet(pet: IPet, action: TPetAction, now: number, name?: string): IPet {
  const current = settlePet(pet, now);

  const reason = careLimits(current, action);

  if (reason) {
    throw new Error(reason);
  }

  switch(action) {
    case "feed":
    case "play":
    case "rest": {
      const {
        changes, xp
      } = petRules.actions[action];

      const {
        min, max
      } = petRules.stats;

      return {
        ...current,
        fullness: clamp(current.fullness + changes.fullness, min, max),
        mood: clamp(current.mood + changes.mood, min, max),
        energy: clamp(current.energy + changes.energy, min, max),
        xp: Math.min(petRules.adult, current.xp + xp)
      };
    }
    case "retry": {
      return current;
    }
    case "interaction": {
      return {
        ...current,
        interaction: !current.interaction
      };
    }
    case "fixed":
    case "quiet":
    case "active": {
      return {
        ...current,
        roamingMode: action
      };
    }
    case "toggle": {
      return {
        ...current,
        roaming: !current.roaming
      };
    }
    case "rename": {
      const next = typeof name === "string" ? name.trim() : "";

      if (!validName(next)) {
        throw new Error("请输入 1 至 10 个字符的宠物名字。");
      }

      return {
        ...current,
        name: next
      };
    }
    default: {
      throw new Error("未知的宠物操作。");
    }
  }
}
