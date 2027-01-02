/** 根据图鉴和领养时间创建单宠初始档案。 */
import type {
  IPet,
  TPetKind
} from "../../types";
import petRules from "../../config/petRules";
import petStats from "../care/petStats";

/**
 * 按领养时间初始化单只宠物，未领养期间不产生离线消耗。
 * @param kind 物种标识。
 * @param now 领养时间戳。
 * @returns 独立的初始档案，默认不在桌面展示。
 */
export default function createPet(kind: TPetKind, now: number): IPet {
  return {
    name: petRules.names[kind],
    createdAt: now,
    updatedAt: now,
    xp: 0,
    roaming: false,
    ...petStats.initial[kind]
  };
}
