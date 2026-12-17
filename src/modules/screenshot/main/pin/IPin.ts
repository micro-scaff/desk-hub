import type {
  BrowserWindow,
  Rectangle,
  Size
} from "electron";

import type IPinView from "../../types/IPinView";
import type TPinBackground from "../../types/TPinBackground";
import type IPinCard from "../../types/IPinCard";
import type IPinBase from "./IPinBase";

/** 图像内容、临时预览与窗口布局相互独立。 */
interface IPin extends IPinView {
  win: BrowserWindow;
  size: Size;
  originalScale: number;
  png?: Uint8Array;
  original?: IPinBase;
  base?: IPinBase;
  history: IPinBase[];
  card?: IPinCard;
  group: string;
  selected: boolean;
  hidden: boolean;
  spaces: boolean;
  background?: TPinBackground;
  stretch: boolean;
  revision: number;
  passthrough?: boolean;
  busy?: boolean;
  loading?: boolean;
  workspace?: {
    before: Rectangle;
    after: Rectangle;
  };
  turn?: {
    bounds: Rectangle;
    after: Rectangle;
    scale: number;
    stretch: boolean;
  };
  thumb?: {
    bounds: Rectangle;
    scale: number;
    stretch: boolean;
    region?: Rectangle;
  };
}

export type { IPin as default };
