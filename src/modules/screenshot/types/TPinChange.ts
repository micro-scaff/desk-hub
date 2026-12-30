import type {
  IRect
} from "@/shared/utils/geometry";

import type TPinBackground from "./TPinBackground";

/**
 * 单张贴图的内容或显示变更，按操作类型携带选区、尺寸或标注等参数。
 */
type TPinChange =
  | {
    kind: "crop" | "region";
    rect: IRect;
  }
  | { kind: "left" | "right" | "horizontal" | "vertical" | "gray" | "invert" | "undo" | "original" }
  | {
    kind: "resize";
    width: number;
    height: number;
    lock: boolean;
  }
  | { kind: "thumb" | "solo" | "select" | "spaces" }
  | {
    kind: "card";
    text: string;
  }
  | {
    kind: "annotate";
    revision: number;
    png: Uint8Array;
  }
  | {
    kind: "background";
    value?: TPinBackground;
  };

export type { TPinChange as default };
