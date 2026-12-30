import type {
  IRect
} from "@/shared/utils/geometry";

import type IPinView from "./IPinView";
import type IPinCard from "./IPinCard";
import type TPinBackground from "./TPinBackground";

/**
 * 发给单个贴图窗口的状态，包含内容版本、局部预览、选中状态和编辑能力。
 */
interface IPinState extends IPinView {
  width: number;
  height: number;
  revision: number;
  canUndo: boolean;
  selected: boolean;
  solo: boolean;
  thumb: boolean;
  stretch: boolean;
  region?: IRect;
  card?: IPinCard;
  background: TPinBackground;
}

export type { IPinState as default };
