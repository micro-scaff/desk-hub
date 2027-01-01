/**
 * 单只宠物的养成存档。三项状态为 0 至 100 的整数，时间以毫秒为单位。
 */
import type IPetStats from "./IPetStats";
import type IAvatarSelection from "../contracts/IAvatarSelection";
import type IMemory from "../interaction/memory/IMemory";

/**
 * 每只宠物独立保存养成进度、桌面偏好和形象。
 */
interface IPet extends IPetStats {
  avatar?: IAvatarSelection;
  roamingMode?: "quiet" | "active" | "fixed";
  rightClickMove?: boolean;
  interaction?: boolean;
  memory?: IMemory;
  desktopScale?: number;
  name: string;
  xp: number;
  legacyAdult?: boolean;
  createdAt: number;
  updatedAt: number;
  roaming: boolean;
}

export type { IPet as default };
