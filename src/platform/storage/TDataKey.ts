import type {
  TToolId
} from "@/shared/contracts/tools";

/**
 * 工具存档和应用级本机记录的存储标识。
 */
type TDataKey = TToolId | "settings" | "onboarding";

export type { TDataKey as default };
