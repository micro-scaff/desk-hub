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

/**
 * 按截止时间推送待办通知，休眠恢复后补发应用运行期间到期的提醒。
 * @param open 点击到期通知时打开待办页面的回调。
 * @param enabled 判断当前是否允许提醒。
 * @returns 保存或导入待办后用于刷新提醒列表的函数。
 */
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
