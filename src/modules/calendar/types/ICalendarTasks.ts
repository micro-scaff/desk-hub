import type ITask from "@/shared/contracts/tasks/ITask";

/** 日历只可切换待办完成状态，不负责新增、改期或删除。 */
interface ICalendarTasks {
  items: readonly ITask[];
  busy: boolean;
  message: string;
  retry?: () => void;
  toggle: (item: ITask) => Promise<boolean>;
}

export type { ICalendarTasks as default };
