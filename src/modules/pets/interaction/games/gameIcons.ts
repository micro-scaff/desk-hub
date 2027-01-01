/**
 * 选择器与局内标题共用同一组游戏图标。
 */
import {
  Bubbles,
  CircleDot,
  Feather,
  HandFist,
  Package,
  Spline,
  TreePine
} from "lucide-react";
import type {
  LucideIcon
} from "lucide-react";

import type {
  TGame
} from "../memory";

/**
 * 全量小游戏按选择器展示顺序排列。
 */
const gameIcons: Record<TGame, LucideIcon> = {
  fetch: CircleDot,
  feather: Feather,
  guess: Package,
  bubbles: Bubbles,
  pinecone: TreePine,
  mimic: Spline,
  tug: HandFist
};

export default gameIcons;
