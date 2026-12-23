import type {
  IPet,
  TPetKind
} from "../types";

/**
 * 计算当前停留的毫秒数，安静模式首次出发时错开猫狗。
 * @param kind 当前宠物。
 * @param mode 漫游模式。
 * @param first 是否首次等待。
 * @returns 到下一次出发的间隔。
 */
export default function roamDelay(kind: TPetKind, mode: IPet["roamingMode"], first: boolean): number {
  if (mode === "active") {
    return 1400 + Math.random() * 2400;
  }

  const base = first && kind === "dog" ? 46_000 : 30_000;

  return base + Math.random() * (first ? 14_000 : 30_000);
}
