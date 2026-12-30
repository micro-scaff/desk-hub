import type ITask from "@/shared/contracts/tasks/ITask";

/**
 * 日历按截止日汇总待办，保留原记录供查看，独立于日程列表。
 */
interface ITaskDay {
  pending: number;
  done: number;
  items: {
    task: ITask;
    time: string;
  }[];
}

export type { ITaskDay as default };
