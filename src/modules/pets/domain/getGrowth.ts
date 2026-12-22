import t from "@/i18";
import {
  clamp
} from "@/shared/utils/geometry";

import petRules from "./petRules";

interface IGrowth {
  stage: 0 | 1 | 2;
  label: string;
  current: number;
  target: number;
}

/**
 * 计算当前阶段进度，成年后保留满格的进度条。
 * @param xp 宠物累计获得的经验值。
 * @returns 阶段编号、显示名称、本阶段经验与本阶段所需经验。
 */
/** 将累计经验换算为成长阶段及本阶段进度。 */
export default function getGrowth(xp: number): IGrowth {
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

  const mature = xp >= adult;

  return {
    stage: mature ? 2 : 1,
    label: t((mature) ? "pets:adultStage" : "pets:growingStage"),
    current: clamp(xp, growing, adult) - growing,
    target: adult - growing
  };
}
