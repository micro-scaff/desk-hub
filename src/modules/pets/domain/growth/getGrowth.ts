/** 根据累计经验和实际达标日期判定三阶段成长状态。 */
import t from "../../i18";
import clamp from "../../utils/math/clamp";
import type {
  IPet,
  IPetUsage
} from "../../types";
import petRules from "../../config/petRules";

interface IGrowth {
  stage: 0 | 1 | 2;
  label: string;
  current: number;
  target: number;
}

/**
 * 计算当前阶段进度，成年后保留满格的进度条。
 * @param pet 当前宠物的养成状态。
 * @param usage 所有宠物共享的使用记录。
 * @returns 阶段编号、显示名称、本阶段经验与本阶段所需经验。
 */
export default function getGrowth(pet: IPet, usage: IPetUsage): IGrowth {
  const {
    xp
  } = pet;

  const {
    growing, adult
  } = petRules;

  if (xp < growing) {
    return {
      stage: 0,
      label: t("pets:youngStage"),
      current: Math.max(0, xp),
      target: growing
    };
  }

  const mature = xp >= adult && usage.days.length >= petRules.activeDays;

  return {
    stage: mature ? 2 : 1,
    label: t((mature) ? "pets:adultStage" : "pets:growingStage"),
    current: clamp(xp, growing, adult) - growing,
    target: adult - growing
  };
}
