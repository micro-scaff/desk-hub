/**
 * 文字处理线程接收的单次输入快照，保留规则顺序和生成结果时使用的语言。
 */
import type {
  TToolId
} from "@/shared/contracts/tools";

/**
 * 单个工具的一次文字计算请求。
 */
interface ITextJob {
  id: TToolId;
  input: string;
  selected: ReadonlySet<string>;
  language: string;
}

export type { ITextJob as default };
