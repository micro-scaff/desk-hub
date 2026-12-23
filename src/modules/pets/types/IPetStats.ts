/**
 * 持久化的三项照顾状态，沿用单只宠物档案中的顶层字段。
 */
interface IPetStats {
  fullness: number;
  mood: number;
  energy: number;
}

export type { IPetStats as default };
