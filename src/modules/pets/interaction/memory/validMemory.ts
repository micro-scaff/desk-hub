/**
 * 校验宠物互动记忆，拒绝未知礼物、畸形坐标和超出范围的统计值。
 */
import kinds from "../../species/kinds";
import type {
  TPetKind
} from "../../types";
import games from "./games";
import gifts from "./gifts";
import type IMemory from "./IMemory";

/**
 * 校验为普通数据记录，并排除未定义字段。
 * @param value 要检查的记录。
 * @param fields 允许存储的字段。
 * @returns 是否只包含指定字段。
 */
function knownKeys(value: unknown, fields: readonly string[]): boolean {
  return Boolean(value && typeof value === "object" && !Array.isArray(value)
    && Object.keys(value).every(key => {
      return fields.includes(key);
    }));
}

/**
 * 互动次数均为非负整数。
 * @param value 待检查的次数。
 * @returns 是否可作为累计次数。
 */
function count(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/**
 * 校验以指定名称为键的次数记录。
 * @param map 可选的次数记录。
 * @param names 合法键名。
 * @returns 是否为有效的统计表或空缺。
 */
function counts(map: Record<string, number> | undefined, names: readonly string[]): boolean {
  return map === undefined || (knownKeys(map, names) && Object.values(map).every(value => {
    return count(value);
  }));
}

/**
 * 检查单只宠物的记忆记录。没有互动记录的旧档直接通过。
 * @param kind 当前宠物物种。
 * @param memory 已保存的互动摘要。
 * @returns 是否可以安全读取。
 */
export default function validMemory(kind: TPetKind, memory?: IMemory): boolean {
  if (memory === undefined) {
    return true;
  }

  if (!knownKeys(memory, [
    "touches",
    "games",
    "friends",
    "gifts",
    "nest",
    "last"
  ])) {
    return false;
  }

  const {
    nest, last, touches, friends
  } = memory;

  return (touches === undefined || count(touches))
    && (last === undefined || (count(last) && last <= 8_640_000_000_000_000))
    && counts(memory.games, games)
    && counts(memory.gifts, gifts[kind])
    && counts(friends, kinds) && friends?.[kind] === undefined
    && (nest === undefined || (knownKeys(nest, [
      "x",
      "y",
      "count"
    ]) && count(nest.count)
      && Number.isFinite(nest.x) && nest.x >= 0 && nest.x <= 1
      && Number.isFinite(nest.y) && nest.y >= 0 && nest.y <= 1));
}
