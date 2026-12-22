import type {
  holiday
} from "../data/holidays";

/** 同一天的月视图单元格和日程侧栏共用这份数据。 */
interface ICalendarDay {
  key: string;
  day: number;
  weekday: string;

  /** 跨月补齐一周的日期，在网格中使用较浅的颜色。 */
  outside: boolean;
  status: ReturnType<typeof holiday>;
  holidayEstimated?: boolean;
  lunarYear: string;
  lunarDate: string;
  festivals: string;
  label: string;
}

export type { ICalendarDay as default };
