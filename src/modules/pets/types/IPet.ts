/** 单只宠物的养成存档。三项状态为 0 至 100 的整数，时间以毫秒为单位。 */
import type IAvatarSelection from "../avatars/contracts/IAvatarSelection";

/**
 * 猫狗各自保存养成进度、桌面偏好和形象。
 */
interface IPet {
  avatar?: IAvatarSelection;
  roamingMode?: "quiet" | "active" | "fixed";
  interaction?: boolean;
  desktopScale?: number;
  name: string;
  xp: number;
  legacyAdult?: boolean;
  fullness: number;
  mood: number;
  energy: number;
  createdAt: number;
  updatedAt: number;
  roaming: boolean;
}

export type { IPet as default };
