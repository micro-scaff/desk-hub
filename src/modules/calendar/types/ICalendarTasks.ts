import type ITask from "@/shared/contracts/tasks/ITask";

/**
 * 供日历展示和切换完成状态的待办列表、加载状态与重试操作。
 */
interface ICalendarTasks {
  items: readonly ITask[];
  busy: boolean;
  message: string;

  /**
   * 加载待办失败时重新读取本机存档。
   * @returns {void} 无返回值。
   */
  retry?: () => void;

  /**
   * 在日历中切换待办的完成状态并保存。
   * @param item 所选日期下要更新的待办记录。
   * @returns 是否成功保存变更并更新共享待办列表。
   */
  toggle: (item: ITask) => Promise<boolean>;
}

export type { ICalendarTasks as default };
