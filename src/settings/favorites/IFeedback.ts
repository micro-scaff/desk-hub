/**
 * 记录可撤销的收藏变更。
 */
import type {
  TToolId
} from "@/shared/contracts/tools";

/**
 * 收藏操作的结果提示和撤销时需要恢复的原始顺序。
 */
interface IFeedback {
  message: string;
  expected: TToolId[];
  previous?: TToolId[];
}

export type { IFeedback as default };
