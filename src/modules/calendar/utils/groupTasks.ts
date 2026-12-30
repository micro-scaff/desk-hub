import type ITask from "@/shared/contracts/tasks/ITask";

import type ITaskDay from "../types/ITaskDay";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * 按本地截止日期汇总待办，忽略未设置或无效的截止时间。
 * @param tasks 日历可见的待办记录。
 * @returns 以日期为键的完成数量和未完成数量，以及按完成状态和截止时刻排序的事项。
 */
export default function groupTasks(tasks: readonly ITask[]): Map<string, ITaskDay> {
  const days = new Map<string, ITaskDay>();

  for (const task of tasks) {
    if (!task.due) {
      continue;
    }

    const date = new Date(task.due);

    const year = date.getFullYear();

    if (!Number.isFinite(year) || year < 0 || year > 9999) {
      continue;
    }

    const key = `${String(year).padStart(4, "0")}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

    const day: ITaskDay = days.get(key) ?? {
      pending: 0,
      done: 0,
      items: []
    };

    day[task.done ? "done" : "pending"] += 1;
    day.items.push({
      task,
      time: `${pad(date.getHours())}:${pad(date.getMinutes())}`
    });
    days.set(key, day);
  }

  // 夏令时结束时本地时钟会回拨，按实际截止时刻排序也可保留秒级先后。
  for (const day of days.values()) {
    day.items = day.items.toSorted((a, b) => {
      return Number(a.task.done) - Number(b.task.done) || Date.parse(a.task.due) - Date.parse(b.task.due);
    });
  }

  return days;
}
