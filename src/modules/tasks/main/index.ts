import {
  app,
  Notification
} from "electron";

import {
  readData
} from "@/platform/storage";

import {
  parseTasks
} from "../utils";
import type {
  ITask
} from "../types";

/** 应用常驻期间提醒到期项目。休眠恢复后补发经过的截止时间，避免启动时重复通知旧任务。 */
export function registerReminders(open: () => void, enabled: () => boolean): (value: unknown) => void {
  let tasks: ITask[] = [];

  let last = Date.now();

  function update(value: unknown): void {
    try {
      tasks = parseTasks(value);
    } catch {
      tasks = [];
    }
  }

  try {
    update(readData("tasks"));
  } catch {
    tasks = [];
  }

  const timer = setInterval(() => {
    const now = Date.now();

    const due = tasks.filter(item => {
      const at = Date.parse(item.due);

      return !item.done && at > last && at <= now;
    });

    last = now;

    if (due.length === 0 || !enabled() || !Notification.isSupported()) {
      return;
    }

    const notice = new Notification({
      title: "待办事项到期",
      body: due.length === 1 ? due[0].title : `有 ${due.length} 项待办到期`
    });

    notice.once("click", open);
    notice.show();
  }, 15_000);

  app.once("will-quit", () => {
    clearInterval(timer);
  });

  return update;
}
