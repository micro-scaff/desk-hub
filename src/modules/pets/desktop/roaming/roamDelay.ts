/** 按漫游模式和出发顺序安排停留时间。 */
import kinds from "../../species/kinds";
import type {
  IPet,
  TPetKind
} from "../../types";

/**
 * 计算当前停留的毫秒数，安静模式首次出发时错开各只宠物。
 * @param kind 当前宠物。
 * @param mode 漫游模式。
 * @param first 是否首次等待。
 * @returns 到下一次出发的间隔。
 */
export default function roamDelay(kind: TPetKind, mode: IPet["roamingMode"], first: boolean): number {
  if (mode === "active") {
    return 1400 + Math.random() * 2400;
  }

  const order = kinds.indexOf(kind);

  const slot = Math.floor(order / 2) + order % 2 * Math.ceil(kinds.length / 2);

  // 所有首发时段均分半分钟，新增物种不会让最后一只越等越久。
  return 30_000 + (first ? (slot + Math.random() * .8) / kinds.length : Math.random()) * 30_000;
}
