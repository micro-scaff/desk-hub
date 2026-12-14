import type {
  IShape
} from "../drawing";
import type {
  IPoint,
  IRect
} from "../geometry";

/** 按下指针时确定操作类型并记录初始位置，后续移动均以初始状态为准。 */
type TDrag =
  | {
    type: "select";
    start: IPoint;
    moved?: boolean;
    previous?: IRect;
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
