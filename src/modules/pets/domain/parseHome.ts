/**
 * 首次使用时初始化猫狗档案，已有存档需完整通过校验后才能结算。
 */
import kinds from "@/modules/pets/species/kinds";

import type {
  IPet,
  IPetHome
} from "../types";
import frequencies from "../interaction/memory/frequencies";
import validMemory from "../interaction/memory/validMemory";
import createPet from "./createPet";
import desktopRoster from "./desktopRoster";
import parseUsage from "./parseUsage";
import petStats from "./petStats";
import petRules from "./petRules";
import settlePet from "./settlePet";
import validName from "./validName";

/**
 * 判断存档字段是否为限定范围内的非负整数。
 * @param value 待校验的值。
 * @param maximum 该字段允许的最大值。
 * @returns 值是否合法。
 */
function validCount(value: unknown, maximum: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= maximum;
}

/**
 * 检查单只宠物的档案，防止异常状态或时间戳进入结算。
 * @param input 从本地存档读取的记录。
 * @returns 记录是否包含完整且有效的宠物数据。
 */
function validPet(input: unknown): input is IPet {
  if (!input || typeof input !== "object") {
    return false;
  }

  const pet = input as Partial<IPet>;

  return validName(pet.name) && typeof pet.roaming === "boolean"
    && (pet.roamingMode === undefined || [
      "quiet",
      "active",
      "fixed"
    ].includes(pet.roamingMode))
    && (pet.rightClickMove === undefined || typeof pet.rightClickMove === "boolean")
    && (pet.interaction === undefined || typeof pet.interaction === "boolean")
    && (pet.desktopScale === undefined || (Number.isSafeInteger(pet.desktopScale) && pet.desktopScale >= 50 && pet.desktopScale <= 180))
    && (pet.legacyAdult === undefined || typeof pet.legacyAdult === "boolean")
    && validCount(pet.xp, petRules.adult) && petStats.valid(pet)
    && validCount(pet.updatedAt, 8_640_000_000_000_000) && validCount(pet.createdAt, pet.updatedAt);
}

/**
 * 解析宠物存档，缺失文件时使用独立的新档案，格式异常时中止以保护原数据。
 * @param input 读取的本地数据，文件不存在时为 null。
 * @param now 当前时间戳，单位为毫秒。
 * @returns 已结算自然消耗并按桌面名额恢复漫游的宠物档案。
 */
export default function parseHome(input: unknown, now: number): IPetHome {
  if (input === null) {
    return {
      usage: {
        days: []
      },
      cat: createPet("cat", now),
      dog: createPet("dog", now)
    };
  }

  const home = input as IPetHome;

  if (!home || typeof home !== "object" || Array.isArray(home)
    || (home.frequency !== undefined && !frequencies.includes(home.frequency))) {
    throw new Error("宠物数据格式有误，请检查本地存档。");
  }

  /**
   * 旧档只读取卡通外观，保留已经取得的成年资格，不补发达标日期。
   * @param pet 读入的单只宠物。
   * @returns 已迁移的宠物。
   */
  function migrate(pet: IPet): IPet {
    const {
      avatar, ...current
    } = settlePet(pet, now);

    const coat = avatar?.configs?.procedural2d;

    if (home.usage === undefined && current.xp >= petRules.adult) {
      current.legacyAdult = true;
    }

    return coat ? {
      ...current,
      avatar: {
        active: "procedural2d",
        configs: {
          procedural2d: coat
        }
      }
    } : current;
  }

  const result = {
    ...home,
    usage: parseUsage(home.usage)
  };

  for (const kind of kinds) {
    const pet = home[kind];

    if (pet === undefined && kind !== "cat" && kind !== "dog") {
      continue;
    }

    if (!validPet(pet) || !validMemory(kind, pet.memory)) {
      throw new Error("宠物数据格式有误，请检查本地存档。");
    }

    result[kind] = migrate(pet);
  }

  return desktopRoster(result).home;
}
