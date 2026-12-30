import t from "@/i18";

/**
 * 将待办筛选状态转换为当前语言的显示名称。
 * @param filter 全部、待完成或已完成的筛选值。
 * @returns 本地化的筛选标签。
 */
export default function taskFilterLabel(filter: string): string {
  if (filter === "全部") {
    return t("common:all");
  }

  return t(filter === "已完成" ? "tasks:completed" : "tasks:pending");
}
