/**
 * 两只宠物共用的提醒开关与标题隐私设置。
 */
interface IReminderSettings {
  tasks: boolean;
  calendar: boolean;
  showTitle: boolean;
  rest: boolean;
  care: boolean;
}

export type { IReminderSettings as default };
