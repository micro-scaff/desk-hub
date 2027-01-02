/**
 * 每种宠物各有一份独立的养成进度与桌面显示偏好。
 */
import type IReminderSettings from "../../settings/IReminderSettings";
import type frequencies from "../../interaction/memory/frequencies";
import type IPet from "./IPet";
import type IPetUsage from "./IPetUsage";
import type TPetKind from "./TPetKind";

/**
 * 新档初始提供奶糖和布丁，其他物种在领养后加入，全家共享日常使用进度。
 */
interface IPetHome extends Partial<Record<TPetKind, IPet>> {
  version: number;
  usage: IPetUsage;
  reminders?: IReminderSettings;
  frequency?: typeof frequencies[number];
  cat: IPet;
  dog: IPet;
}

export type { IPetHome as default };
