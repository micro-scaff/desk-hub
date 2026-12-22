import t from "@/i18";

/** 将存档兼容的待办筛选状态转换为当前语言的显示名称。 */
export default function taskFilterLabel(filter: string): string {
  if (filter === "全部") {
    return t("common:all");
  }

  return t(filter === "已完成" ? "tasks:completed" : "tasks:pending");
}
