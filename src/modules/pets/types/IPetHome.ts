/** 每种宠物各有一份独立的养成进度与桌面显示偏好。 */
import type IReminderSettings from "../reminders/domain/IReminderSettings";
import type IPet from "./IPet";
import type IPetUsage from "./IPetUsage";

/**
 * 两只宠物的独立档案与共享的日常使用进度。
 */
interface IPetHome {
  usage: IPetUsage;
  reminders?: IReminderSettings;
  cat: IPet;
  dog: IPet;
}

export type { IPetHome as default };
