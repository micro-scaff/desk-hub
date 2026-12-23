/** 首次使用时初始化猫狗档案，已有存档需完整通过校验后才能结算。 */
import type {
  IPet,
  IPetHome
} from "../types";
import petRules from "./petRules";
import settlePet from "./settlePet";
import validName from "./validName";

/**
 * 判断存档字段是否为限定范围内的非负整数。
 * @param value 待校验的值。
 * @param maximum 该字段允许的最大值，普通状态默认为 100。
 * @returns 值是否合法。
 */
function validCount(value: unknown, maximum = 100): value is number {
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
      "active"
    ].includes(pet.roamingMode))
    && validCount(pet.xp, petRules.adult) && validCount(pet.energy)
    && validCount(pet.fullness) && validCount(pet.mood)
    && validCount(pet.updatedAt, 8_640_000_000_000_000) && validCount(pet.createdAt, pet.updatedAt);
}

/**
 * 解析两只宠物的存档，缺失文件时使用独立的新档案，格式异常时中止以保护原数据。
 * @param input 读取的本地数据，文件不存在时为 null。
 * @param now 当前时间戳，单位为毫秒。
 * @returns 结算到当前时间的猫狗档案。
 */
export default function parseHome(input: unknown, now: number): IPetHome {
  if (input === null) {
    const initial = {
      createdAt: now,
      updatedAt: now,
      xp: 0,
      roaming: false
    };

    return {
      cat: {
        ...initial,
        name: "奶糖",
        fullness: 68,
        mood: 82,
        energy: 74
      },
      dog: {
        ...initial,
        name: "布丁",
        fullness: 74,
        mood: 76,
        energy: 66
      }
    };
  }

  const home = input as Partial<IPetHome>;

  if (!home || !validPet(home.cat) || !validPet(home.dog)) {
    throw new Error("宠物数据格式有误，请检查本地存档。");
  }

  return {
    cat: settlePet(home.cat, now),
    dog: settlePet(home.dog, now)
  };
}
