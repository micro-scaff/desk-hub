import type IHolidayPlan from "./IHolidayPlan";

/**
 * 月历使用的已校验年度公告及网页月度参考数据。
 */
interface IHolidayMonth {
  plans: IHolidayPlan[];
  reference?: Record<string, "休" | "班">;
}

export type { IHolidayMonth as default };
