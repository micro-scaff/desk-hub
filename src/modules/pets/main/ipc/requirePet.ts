/** 校验庭院操作的目标及最新桌面名额。 */
import {
  desktopRoster,
  petRules
} from "../../domain";
import type {
  IPet,
  IPetHome,
  TPetAction,
  TPetKind
} from "../../types";

/**
 * 拒绝未领养的目标和超额开启漫游的请求，满员时仍可让宠物回家。
 * @param home 主进程刚读取的家庭档案。
 * @param kind 已通过物种清单校验的标识。
 * @param action 当前操作，外观和尺寸设置可省略。
 * @returns 已领养宠物在当前快照中的记录。
 */
export default function requirePet(home: IPetHome, kind: TPetKind, action?: TPetAction): IPet {
  const pet = home[kind];

  if (!pet) {
    throw new Error("请先在庭院领养这只宠物。");
  }

  if (action === "toggle" && !pet.roaming && desktopRoster(home).full) {
    throw new Error(`桌面最多同时放 ${petRules.maxDesktopPets} 只宠物，请先让一只回家。`);
  }

  return pet;
}
