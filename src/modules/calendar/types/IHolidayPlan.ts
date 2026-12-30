/**
 * 经年度公告来源与日期校验的节假日记录，按通知年份保存。
 */
interface IHolidayPlan {
  year: number;
  papers: string[];
  days: Record<string, "休" | "班">;
}

export type { IHolidayPlan as default };
