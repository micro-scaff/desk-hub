/** 维护系统通知的到期检查，不在两次到期之间反复解析待办列表。 */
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
 * @param loadOnStart 是否自行读取初始存档，宿主同步装载时可关闭。
 * @returns 保存或导入待办后用于刷新提醒列表的函数。
 */
export function registerReminders(open: () => void, enabled: () => boolean, loadOnStart = true): (value: unknown) => void {
  let tasks: ITask[] = [];

  let last = Date.now();

  let next = -Infinity;

  let zone = "";

  /**
   * 仅跟踪未完成且指定了截止时间的待办，下一次检查时重算最近期限。
   * @param value 保存或导入后的完整待办存档。
   * @returns {void} 无返回值。
   */
  function update(value: unknown): void {
    next = -Infinity;

    try {
      tasks = parseTasks(value).filter(item => {
        return !item.done && item.due;
      });
    } catch {
      tasks = [];
    }
  }

  if (loadOnStart) {
    try {
      update(readData("tasks"));
    } catch {
      tasks = [];
    }
  }

  const timer = setInterval(() => {
    const now = Date.now();

    // 本地截止时间随设备时区解释；时区变化和时钟回拨都要重新确定最近期限。
    const local = tasks.length > 0 ? new Intl.DateTimeFormat().resolvedOptions().timeZone : "";

    if (now >= last && now < next && local === zone) {
      last = now;

      return;
    }

    zone = local;
    next = Infinity;
    const due = tasks.filter(item => {
      const at = Date.parse(item.due);

      if (at > now) {
        next = Math.min(next, at);
      }

      return at > last && at <= now;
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
