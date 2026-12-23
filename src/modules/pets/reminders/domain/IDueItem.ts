/**
 * 应用传入的有效提醒。不包含事项描述或其他工具的专属字段。
 */
interface IDueItem {
  type: "tasks" | "calendar";
  id: string;
  at: number;
  title: string;
}

export type { IDueItem as default };
