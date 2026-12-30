import type {
  ICalendarTasks
} from "./types";

/**
 * 日历页面的激活状态和可选的待办数据接口。
 */
interface ICalendarProps {
  active?: boolean;
  tasks?: ICalendarTasks;
}

export type { ICalendarProps as default };
