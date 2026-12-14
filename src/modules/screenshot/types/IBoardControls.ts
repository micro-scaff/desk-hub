import type {
  RefObject
} from "react";

import type {
  IShape,
  TDrawingTool
} from "../utils/drawing";
import type {
  IRect
} from "../utils/geometry";

/** 画布与拖拽逻辑共用的状态和回调。一次拖动结束后才将标注交给历史记录。 */
interface IBoardControls {
  image: HTMLImageElement;
  canvas: RefObject<HTMLCanvasElement | null>;
  tool: TDrawingTool;
  color: string;
  selection?: IRect;
  select: (selection?: IRect) => void;
  commit: (mark: IShape) => void;
}

export type { IBoardControls as default };
