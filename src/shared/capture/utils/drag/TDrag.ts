import type {
  IShape
} from "../drawing";
import type {
  IPoint,
  IRect
} from "../geometry";

/**
 * 记录按下时的手势和初始位置。仅首次单击可提交按下时命中的窗口。
 */
type TDrag =
  | {
    type: "select";
    start: IPoint;
    moved?: boolean;
    previous?: IRect;
    candidate?: IRect;
  }
  | {
    type: "move";
    start: IPoint;
    box: IRect;
  }
  | {
    type: "resize";
    direction: string;
    box: IRect;
  }
  | {
    type: "paint";
    mark: IShape;
    bounds: IRect;
  };

export type { TDrag as default };
