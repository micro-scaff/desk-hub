import type {
  ICalendarTasks
} from "./types";

/** index 的组件参数。 */
interface ICalendarProps {
  active?: boolean;
  tasks?: ICalendarTasks;
}

export type { ICalendarProps as default };
