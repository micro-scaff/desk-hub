/**
 * 所有宠物共享的本地日历记录，保存达标日期与最近一个尚未达标的日期及次数。
 */
interface IPetUsage {
  days: string[];
  pending?: {
    date: string;
    count: number;
  };
}

export type { IPetUsage as default };
