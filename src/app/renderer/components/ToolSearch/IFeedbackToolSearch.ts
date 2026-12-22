import type {
  TToolId
} from "@/shared/contracts/tools";

/** ToolSearch 的组件参数。 */
interface IFeedback {
  message: string;
  previous?: TToolId[];
}

export type { IFeedback as default };
