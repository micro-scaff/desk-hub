import type {
  holiday
} from "../data/holidays";

/**
 * 月历单元格和日程侧栏共用的公历、农历、节日及调休信息。
 */
interface ICalendarDay {
  key: string;
  day: number;
  weekday: string;

  /**
   * 是否为补齐整周而展示的相邻月份日期。
   */
  outside: boolean;
  status: ReturnType<typeof holiday>;
  holidayEstimated?: boolean;
  lunarYear: string;
  lunarDate: string;
  festivals: string;
  label: string;
}

export type { ICalendarDay as default };
