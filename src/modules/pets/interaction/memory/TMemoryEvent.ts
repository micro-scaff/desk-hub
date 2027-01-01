/**
 * 浮层仅可上报一次已发生的互动，由主进程定量累计。
 */
import type {
  TPetKind
} from "../../types";
import type TGame from "./TGame";
import type TGift from "./TGift";

/**
 * 可记录的单次行为。落点使用 0 到 1 的坐标，不接受客户端传入的次数和时间。
 */
type TMemoryEvent =
  | { type: "touch" }
  | { type: "game";
game: TGame; }
  | { type: "friend";
friend: TPetKind; }
  | { type: "nest";
x: number;
y: number; }
  | { type: "gift";
gift: TGift; }
  | { type: "visit" };

export type { TMemoryEvent as default };
