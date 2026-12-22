import t from "@/i18";
import type {
  TTransferKey
} from "@/shared/contracts/transfer";

/** 返回数据迁移类别在当前语言下的显示名称。 */
export default function transferLabel(key: TTransferKey): string {
  const keys: Record<TTransferKey, string> = {
    tasks: "tools:tasks",
    calendar: "common:calendarEvents",
    notes: "tools:notes",
    settings: "common:applicationSettings",
    pets: "tools:pets"
  };

  return t(keys[key]);
}
