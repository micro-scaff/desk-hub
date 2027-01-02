/** 整理宠物提醒开关，缺失的选项沿用当前规则。 */
import type IReminderSettings from "./IReminderSettings";
import policy from "../reminders/domain/policy";

/**
 * 读取当前庭院的独立提醒偏好，忽略不能识别的字段。
 * @param source 存档中的提醒设置。
 * @returns 只含布尔开关的配置。
 */
export default function readOptions(source?: Partial<IReminderSettings>): IReminderSettings {
  const settings: IReminderSettings = {
    tasks: policy.tasks,
    calendar: policy.calendar,
    showTitle: policy.showTitle,
    rest: policy.rest,
    care: policy.care
  };

  for (const key of Object.keys(settings) as (keyof IReminderSettings)[]) {
    const value = source?.[key];

    if (typeof value === "boolean") {
      settings[key] = value;
    }
  }

  return settings;
}
