import t from "@/i18";
import type {
  TTransferKey
} from "@/shared/contracts/transfer";

/**
 * 读取迁移预览中各分类的本地化名称。
 * @param key 数据类别。
 * @returns 当前语言下的分类名称。
 */
export default function transferLabel(key: TTransferKey): string {
  const keys: Record<TTransferKey, string> = {
    tasks: "tools:tasks",
    calendar: "calendar:events",
    notes: "tools:notes",
    settings: "common:settings",
    pets: "tools:pets"
  };

  return t(keys[key]);
}
