/** 从当前宠物规则读取提醒间隔并转换为毫秒。 */
import config from "../../config/rules.json" with { type: "json" };

/**
 * 时间策略均以毫秒表示，仅主进程计时器使用。
 */
const policy = {
  ...config.reminders,
  workMs: config.reminders.workMinutes * 60_000,
  resetMs: config.reminders.resetMinutes * 60_000,
  laterMs: config.reminders.snoozeMinutes * 60_000,
  displayMs: config.reminders.displaySeconds * 1000
};

export default policy;
