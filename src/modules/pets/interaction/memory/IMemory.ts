/**
 * 限定可记录的互动摘要，不保留鼠标移动轨迹和桌面内容。
 */
import type {
  TPetKind
} from "../../types";
import type TGame from "./TGame";
import type TGift from "./TGift";

/**
 * 计数按宠物分开保存。窝点使用工作区内的相对坐标，最近见面时间为毫秒时间戳。
 */
interface IMemory {
  touches?: number;
  games?: Partial<Record<TGame, number>>;
  friends?: Partial<Record<TPetKind, number>>;
  gifts?: Partial<Record<TGift, number>>;
  nest?: {
    x: number;
    y: number;
    count: number;
  };
  last?: number;
}

export type { IMemory as default };
